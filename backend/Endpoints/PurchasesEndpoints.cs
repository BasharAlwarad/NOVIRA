using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Hubs;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record VerifySessionRequest(string Tier, string SessionId);

public record PurchaseListItem(
    Guid Id, string Tier, int AmountEur, string Status, DateTime PaidAt, DateTime? RefundedAt, bool HasInvoice);

// AccessUntil: when the current tier's paid period ends (the Gold
// monthly fee's next due date for Tier3); null for grandfathered
// never-expiring access. Renewed: this payment stacked a month onto a
// still-running one. Both feed the "Payment confirmed" line on /account.
public record VerifySessionResponse(string EffectiveTier, bool AlreadyProcessed, DateTime? AccessUntil = null, bool Renewed = false);

// Verifies a completed Stripe Checkout Session server-side and, if it
// checks out, records a Purchase — the MVP alternative to a full webhook
// receiver (see Architecture.md's payment section). The frontend lands
// back on /account with ?checkout_session={id} after Stripe's Payment Link
// redirect and calls this once. Known limitation carried over from that
// design: a user who pays but never returns to the redirect URL never gets
// unlocked this way — a real webhook is the eventual fix, not built yet.
public static class PurchasesEndpoints
{
    public static void MapPurchasesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/purchases").AddEndpointFilter<SessionAuthFilter>();

        group.MapPost("/verify-session", async (
            VerifySessionRequest request,
            HttpContext httpContext,
            AppDbContext db,
            StripeCheckoutClient stripeClient,
            IHubContext<MessagesHub> hub,
            ILoggerFactory loggerFactory) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            if (!Enum.TryParse<PurchaseTier>(request.Tier, ignoreCase: true, out var tier))
            {
                return Results.BadRequest(new { message = "Unknown tier." });
            }

            if (string.IsNullOrWhiteSpace(request.SessionId))
            {
                return Results.BadRequest(new { message = "Missing session id." });
            }

            // Idempotent: a page refresh on /account?checkout_session=...
            // would otherwise hit the unique index and fail on the second
            // call for the same, already-processed session.
            var existing = await db.Purchases.FirstOrDefaultAsync(p => p.StripeSessionId == request.SessionId);
            if (existing is not null)
            {
                if (existing.UserId != user.Id)
                {
                    // Someone else's session id being replayed against this
                    // account — never grant access on the strength of that.
                    return Results.BadRequest(new { message = "This checkout session does not belong to your account." });
                }

                return Results.Ok(await BuildResponseAsync(db, user.Id, alreadyProcessed: true));
            }

            // Loaded once here and reused below (Tier2's carry-up branch used
            // to run its own separate query for this) — also the real,
            // general duplicate-purchase guard (found live 2026-11-26,
            // full-app QA pass: one account ended up with 3 separate Paid
            // Tier2 Purchase rows from genuinely distinct Stripe sessions a
            // few minutes apart — a double-click, a refreshed redirect, or
            // two open tabs). If this session's tier doesn't move the user
            // past where they already are, there's nothing new to grant —
            // short-circuit before even contacting Stripe, rather than
            // insert another real Purchase row for a tier already owned.
            var priorPurchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
            var currentEffectiveTier = EffectiveTierCalculator.Compute(priorPurchases);

            // Early renewal (2026-12-04, founder's call): paying again for
            // the tier you currently hold, while a dated month of it is
            // still running, stacks a new month onto the end of the current
            // one — before this, the duplicate guard below turned it away
            // as a duplicate, so the 7-day reminder's "renew now" took the
            // money and granted nothing. Applies to Bronze, Silver and Gold
            // alike. Not a renewal: grandfathered never-expiring purchases
            // (nothing to extend) and a lower tier than the one held.
            var now = DateTime.UtcNow;
            var currentPeriodEnd = CurrentPeriodEnd(priorPurchases, tier, now);
            var isEarlyRenewal = PurchaseTierRank(tier) == EffectiveTierRank(currentEffectiveTier) && currentPeriodEnd is not null;

            if (PurchaseTierRank(tier) <= EffectiveTierRank(currentEffectiveTier) && !isEarlyRenewal)
            {
                // Not dev-only — this is a real production billing-safety
                // signal. Doesn't issue a refund itself (that stays a human/
                // Stripe-dashboard action, same as every other refund in
                // this app); it just leaves a trace that a genuinely new
                // session was verified-paid for a tier the user already has,
                // so the founder can check Stripe for a duplicate charge.
                loggerFactory.CreateLogger("Purchases").LogWarning(
                    "Duplicate purchase attempt: user {UserId} is already {CurrentTier}, but verified a new " +
                    "session {SessionId} for {Tier}. Not recorded as a new purchase — check Stripe for a " +
                    "possible duplicate charge needing a refund.",
                    user.Id, currentEffectiveTier, request.SessionId, tier);

                return Results.Ok(await BuildResponseAsync(db, user.Id, alreadyProcessed: true));
            }

            var session = await stripeClient.GetSessionAsync(request.SessionId);
            if (session is null)
            {
                return Results.BadRequest(new { message = "Could not verify this checkout session with Stripe." });
            }

            if (session.PaymentStatus != "paid")
            {
                return Results.BadRequest(new { message = "This checkout session has not been paid." });
            }

            // From here on Stripe has really taken the money, so any
            // rejection below must leave a trace the founder will actually
            // see — not just a red line on the user's page (found live
            // 2026-12-03, see UnrecordedPayment.cs). Records it once per
            // session (a refreshed redirect re-runs this), tells the user
            // plainly what happened, and logs a warning.
            async Task<IResult> RejectPaidSessionAsync(string reason)
            {
                var alreadyLogged = await db.UnrecordedPayments.AnyAsync(u => u.StripeSessionId == request.SessionId);
                if (!alreadyLogged)
                {
                    db.UnrecordedPayments.Add(new UnrecordedPayment
                    {
                        UserId = user.Id,
                        UserEmail = user.Email,
                        StripeSessionId = request.SessionId,
                        Tier = tier,
                        AmountCents = session.AmountTotal,
                        Currency = session.Currency,
                        Reason = reason,
                    });
                    await db.SaveChangesAsync();

                    loggerFactory.CreateLogger("Purchases").LogWarning(
                        "Paid Stripe session {SessionId} for {Tier} by user {UserId} was NOT recorded: {Reason}. " +
                        "Needs a manual grant or a refund.",
                        request.SessionId, tier, user.Id, reason);

                    await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.PaymentUnrecorded());
                }

                return Results.BadRequest(new
                {
                    message = "We received your payment but couldn't match it to your account automatically. " +
                              "We've been notified and will sort it out — please don't pay again.",
                });
            }

            // Tier 3's first-month amount is carry-up adjusted per user (see
            // Tier3PricingCalculator) and frozen onto the case at
            // send-agreement time — never TierPricing's flat constant,
            // unlike Tier1. Also requires the agreement to actually have
            // been sent and signed first; payment is never sufficient on
            // its own for this tier, since it's not self-checkout. A
            // renewal (month 2 onward — any prior Paid Tier3 purchase
            // already exists, whether or not it's still active) is NOT
            // re-discounted — same one-time-credit rule as every other
            // tier — so it charges Tier3PricingCalculator.FullGoldMonthlyEur
            // instead of the frozen first-month amount.
            //
            // Tier 2 also carries up a credit (Tier2PricingCalculator) but,
            // unlike Tier3, stays self-checkout — no agreement/signature
            // gate, just recomputed fresh from the Purchase ledger here.
            Tier3Case? tier3Case = null;
            var isFirstTier3Payment = false;
            int expectedAmountEur;
            if (tier == PurchaseTier.Tier3)
            {
                tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
                if (tier3Case is null || tier3Case.MonthlyAmountEur is null)
                {
                    return await RejectPaidSessionAsync("No Tier 3 agreement has been sent for this account yet.");
                }
                if (tier3Case.SignedAt is null)
                {
                    return await RejectPaidSessionAsync("The Tier 3 agreement was not signed before paying.");
                }

                isFirstTier3Payment = !priorPurchases.Any(p => p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Paid);
                expectedAmountEur = isFirstTier3Payment
                    ? tier3Case.MonthlyAmountEur.Value
                    : Tier3PricingCalculator.FullGoldMonthlyEur;
            }
            else if (tier == PurchaseTier.Tier2)
            {
                // The Bronze credit is for upgrading, once. Renewing Silver is
                // always the full price, even if an older Bronze month that
                // was credited at upgrade time is technically still running.
                expectedAmountEur = isEarlyRenewal
                    ? Tier2PricingCalculator.FullTier2Eur
                    : Tier2PricingCalculator.GetExpectedAmountEur(priorPurchases);
            }
            else
            {
                expectedAmountEur = TierPricing.GetExpectedAmountEur(tier);
            }

            var expectedAmountCents = expectedAmountEur * 100L;

            if (session.Currency?.ToLowerInvariant() != "eur" || session.AmountTotal != expectedAmountCents)
            {
                return await RejectPaidSessionAsync(
                    $"Paid {session.AmountTotal} {session.Currency}, expected {expectedAmountCents} eur for this tier.");
            }

            // Monthly-access restructure (Monetization-Strategy.md §4.2e,
            // 2026-11-30) — every purchase grants exactly one calendar
            // month of access. An early renewal starts that month when the
            // current one ends (no paid days lost); anything else — a new
            // tier, or renewing after access already lapsed — starts now.
            var purchase = new Purchase
            {
                UserId = user.Id,
                Tier = tier,
                AmountEur = expectedAmountEur,
                StripeSessionId = request.SessionId,
                StripeInvoiceId = session.Invoice,
                ExpiresAt = (currentPeriodEnd ?? now).AddMonths(1),
            };
            db.Purchases.Add(purchase);

            // Only the FIRST Tier3 payment advances the case to
            // AgreementSigned — a routine monthly renewal on an
            // already-advanced case (e.g. ActiveSearch, Secured) must not
            // reset its status backward (real bug found during the
            // monthly-access restructure, 2026-12-01: this used to run
            // unconditionally on every Tier3 payment verification).
            if (tier3Case is not null && isFirstTier3Payment)
            {
                tier3Case.Status = Tier3CaseStatus.AgreementSigned;
                tier3Case.UpdatedAt = DateTime.UtcNow;
            }

            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // Lost a race against a concurrent call verifying the same
                // session id (the unique index rejected the insert) — same
                // outcome as the idempotent path above.
                return Results.Ok(await BuildResponseAsync(db, user.Id, alreadyProcessed: true));
            }

            if (tier3Case is not null && isFirstTier3Payment)
            {
                await MessagesEndpoints.CreateAdminMessageAsync(
                    db, hub, user.Id, MessageTemplates.Tier3Started(tier3Case.Path, purchase.ExpiresAt!.Value));
            }
            else if (tier3Case is not null)
            {
                await MessagesEndpoints.CreateAdminMessageAsync(
                    db, hub, user.Id, MessageTemplates.Tier3MonthlyFeeReceived(purchase.ExpiresAt!.Value));
            }
            else if (isEarlyRenewal)
            {
                await MessagesEndpoints.CreateAdminMessageAsync(
                    db, hub, user.Id, MessageTemplates.AccessRenewed(tier, purchase.ExpiresAt!.Value));
            }
            else
            {
                // Study B1/B2/C1/C2/C3 (2026-12-03, founder's own ask — a
                // Bronze purchase used to send nothing at all). Says what was
                // just unlocked, until when, and the one thing to do first.
                // The match count is the same one /matches shows
                // (MatchingEndpoints.cs: every Approved opportunity through
                // MatchingService); null when there's no profile yet, since
                // matching an empty profile means nothing.
                int? matchCount = null;
                if (user.ProfileUpdatedAt is not null)
                {
                    var approvedOpportunities = await db.Opportunities
                        .Where(o => o.Status == OpportunityStatus.Approved)
                        .ToListAsync();
                    matchCount = MatchingService.Match(user, approvedOpportunities).Count;
                }

                // Any earlier Paid purchase at this same tier means it had
                // lapsed (a still-running one is the early-renewal branch above).
                var isReturning = priorPurchases.Any(p => p.Tier == tier && p.Status == PurchaseStatus.Paid);

                var welcome = tier == PurchaseTier.Tier2
                    ? MessageTemplates.SilverWelcome(
                        matchCount,
                        purchase.ExpiresAt!.Value,
                        bronzeCreditEur: expectedAmountEur < Tier2PricingCalculator.FullTier2Eur
                            ? Tier2PricingCalculator.FullTier2Eur - expectedAmountEur
                            : null,
                        isReturning)
                    : MessageTemplates.BronzeWelcome(matchCount, purchase.ExpiresAt!.Value, isReturning);
                await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, welcome);
            }

            return Results.Ok(await BuildResponseAsync(db, user.Id, alreadyProcessed: false, renewed: isEarlyRenewal));
        });

        // The user's own payments, newest first — the "Payments" list on the
        // Plan tab (added 2026-12-04 with invoices). HasInvoice only says
        // whether a Stripe invoice id is stored; the link itself is fetched
        // fresh on click (GET /purchases/{id}/invoice).
        group.MapGet("/", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var purchases = await db.Purchases
                .Where(p => p.UserId == user.Id)
                .OrderByDescending(p => p.CreatedAt)
                .Select(p => new PurchaseListItem(
                    p.Id, p.Tier.ToString(), p.AmountEur, p.Status.ToString(), p.CreatedAt, p.RefundedAt,
                    p.StripeInvoiceId != null))
                .ToListAsync();
            return Results.Ok(purchases);
        });

        // Invoices (2026-12-04, founder's call: Stripe issues them). Every
        // Payment Link has post-payment invoices turned on, with the § 19
        // UStG small-business footer; Stripe numbers, stores and hosts the
        // invoice, and the seller details come from the Stripe account's
        // own business settings. This only returns a fresh link to it, for
        // the signed-in user's own payment. Payments from before invoices
        // were turned on have none (404). If the id wasn't stored at
        // verification time, it's looked up once from the checkout session
        // and kept.
        group.MapGet("/{id:guid}/invoice", async (Guid id, HttpContext httpContext, AppDbContext db, StripeCheckoutClient stripeClient) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var purchase = await db.Purchases.FirstOrDefaultAsync(p => p.Id == id && p.UserId == user.Id);
            if (purchase is null)
            {
                return Results.NotFound(new { message = "Payment not found." });
            }

            if (purchase.StripeInvoiceId is null)
            {
                var session = await stripeClient.GetSessionAsync(purchase.StripeSessionId);
                if (session?.Invoice is null)
                {
                    return Results.NotFound(new { message = "There's no invoice for this payment." });
                }
                purchase.StripeInvoiceId = session.Invoice;
                await db.SaveChangesAsync();
            }

            var invoice = await stripeClient.GetInvoiceAsync(purchase.StripeInvoiceId);
            var url = invoice?.HostedInvoiceUrl ?? invoice?.InvoicePdf;
            if (url is null)
            {
                return Results.Json(new { message = "Could not load the invoice from Stripe. Please try again." }, statusCode: 502);
            }
            return Results.Ok(new { url, number = invoice!.Number });
        });
    }

    private static async Task<VerifySessionResponse> BuildResponseAsync(
        AppDbContext db, Guid userId, bool alreadyProcessed, bool renewed = false)
    {
        var purchases = await db.Purchases.Where(p => p.UserId == userId).ToListAsync();
        var effectiveTier = EffectiveTierCalculator.Compute(purchases);
        return new VerifySessionResponse(
            effectiveTier.ToString(), alreadyProcessed,
            EffectiveTierCalculator.ComputeExpiresAt(purchases, effectiveTier), renewed);
    }

    // The end of the latest still-running, dated month at this tier — null
    // when there is none (nothing active, or only grandfathered purchases
    // with no end date). Also excludes the Tier3 success-fee row, whose
    // ExpiresAt is deliberately already in the past.
    private static DateTime? CurrentPeriodEnd(IEnumerable<Purchase> purchases, PurchaseTier tier, DateTime now) =>
        purchases
            .Where(p => p.Tier == tier && p.Status == PurchaseStatus.Paid && p.ExpiresAt > now)
            .Select(p => p.ExpiresAt)
            .Max();

    // Comparable ranks across the two separate enums (PurchaseTier has no
    // Free value, EffectiveTier does) — mirrors the TIER_RANK map
    // frontend/src/components/tier-upgrade-options.tsx already uses
    // client-side for the same "is this tier already covered" comparison.
    private static int PurchaseTierRank(PurchaseTier tier) => tier switch
    {
        PurchaseTier.Tier1 => 1,
        PurchaseTier.Tier2 => 2,
        PurchaseTier.Tier3 => 3,
        _ => 0,
    };

    private static int EffectiveTierRank(EffectiveTier tier) => tier switch
    {
        EffectiveTier.Free => 0,
        EffectiveTier.Tier1 => 1,
        EffectiveTier.Tier2 => 2,
        EffectiveTier.Tier3 => 3,
        _ => 0,
    };
}
