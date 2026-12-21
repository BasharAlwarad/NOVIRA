using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Endpoints;
using Novira.Backend.Hubs;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

public enum PaymentOutcome
{
    // A Purchase was written just now.
    Recorded,
    // This Stripe session was already recorded for this user (the webhook
    // and the redirect both arrive for every payment; whichever is second
    // lands here).
    AlreadyRecorded,
    // The session belongs to a different account.
    NotForThisUser,
    // Stripe couldn't be reached or doesn't know the session.
    StripeUnavailable,
    // Stripe says the session isn't paid (yet).
    NotPaid,
    // Paid, but not recordable (no agreement, wrong amount, already on that
    // plan…). Logged as an UnrecordedPayment for the founder.
    Rejected,
}

public record PaymentRecordResult(PaymentOutcome Outcome, Purchase? Purchase = null, bool Renewed = false, string? Message = null);

// The one place that turns a paid Stripe Checkout Session into a Purchase
// (extracted 2026-12-05 from POST /purchases/verify-session and
// /tier3/verify-success-fee-session). Called by both the browser redirect
// after paying and the Stripe webhook (StripeWebhookEndpoints.cs), so a
// payment is recorded once whichever arrives first, and a user who closes
// the tab after paying still gets what they paid for. Every check is
// against Stripe's own record of the session, never the caller's word.
public class PaymentRecorder(
    AppDbContext db,
    IStripeClient stripe,
    IHubContext<MessagesHub> hub,
    EmailNotifier emailNotifier,
    ILogger<PaymentRecorder> logger)
{
    public const string RejectedUserMessage =
        "We received your payment but couldn't match it to your account automatically. " +
        "We've been notified and will sort it out — please don't pay again.";

    // A month of Bronze/Silver/Gold.
    public async Task<PaymentRecordResult> RecordAccessPaymentAsync(User user, PurchaseTier tier, string sessionId)
    {
        var existing = await db.Purchases.FirstOrDefaultAsync(p => p.StripeSessionId == sessionId);
        if (existing is not null)
        {
            return await AlreadyRecordedAsync(existing, user);
        }

        var priorPurchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
        var currentEffectiveTier = EffectiveTierCalculator.Compute(priorPurchases);

        // Early renewal (2026-12-04, founder's call): paying again for the
        // tier you currently hold, while a dated month of it is still
        // running, stacks a new month onto the end of the current one.
        // Applies to Bronze, Silver and Gold alike. Not a renewal:
        // grandfathered never-expiring purchases (nothing to extend) and a
        // lower tier than the one held.
        var now = DateTime.UtcNow;
        var currentPeriodEnd = CurrentPeriodEnd(priorPurchases, tier, now);
        var isEarlyRenewal = PurchaseTierRank(tier) == EffectiveTierRank(currentEffectiveTier) && currentPeriodEnd is not null;

        var session = await stripe.GetSessionAsync(sessionId);
        if (session is null)
        {
            return new(PaymentOutcome.StripeUnavailable, Message: "Could not verify this checkout session with Stripe.");
        }
        if (session.PaymentStatus != "paid")
        {
            return new(PaymentOutcome.NotPaid, Message: "This checkout session has not been paid.");
        }

        // From here on Stripe has really taken the money, so every refusal
        // leaves a trace the founder sees (UnrecordedPayment).

        // The duplicate-purchase guard (2026-11-26): a tier that doesn't
        // move the user past where they already are, and isn't a renewal.
        // Until 2026-12-05 this only wrote a log line; now it's on the
        // Revenue page like every other paid-but-unrecorded session, since
        // it usually means a charge to refund (a double click, two tabs, a
        // stale lower-tier link while on Gold).
        if (PurchaseTierRank(tier) <= EffectiveTierRank(currentEffectiveTier) && !isEarlyRenewal)
        {
            return await RejectAsync(user, tier, session,
                $"Paid for {tier} while already on {currentEffectiveTier} — likely a duplicate charge to refund.");
        }

        // Tier 3's first-month amount is carry-up adjusted per user (see
        // Tier3PricingCalculator) and frozen onto the case at
        // send-agreement time — never TierPricing's flat constant. Also
        // requires the agreement to have been sent and signed first. A
        // renewal (any prior Paid Tier3 purchase) charges the full monthly
        // fee. Tier 2 carries up a Bronze credit but stays self-checkout.
        Tier3Case? tier3Case = null;
        var isFirstTier3Payment = false;
        int expectedAmountEur;
        if (tier == PurchaseTier.Tier3)
        {
            tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
            if (tier3Case is null || tier3Case.MonthlyAmountEur is null)
            {
                return await RejectAsync(user, tier, session, "No Tier 3 agreement has been sent for this account yet.");
            }
            if (tier3Case.SignedAt is null)
            {
                return await RejectAsync(user, tier, session, "The Tier 3 agreement was not signed before paying.");
            }

            isFirstTier3Payment = !priorPurchases.Any(p => p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Paid);
            expectedAmountEur = isFirstTier3Payment
                ? tier3Case.MonthlyAmountEur.Value
                : Tier3PricingCalculator.FullGoldMonthlyEur;
        }
        else if (tier == PurchaseTier.Tier2)
        {
            // The Bronze credit is for upgrading, once; renewing Silver is
            // always the full price.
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
            return await RejectAsync(user, tier, session,
                $"Paid {session.AmountTotal} {session.Currency}, expected {expectedAmountCents} eur for this tier.");
        }

        // Every purchase grants one calendar month of access (§4.2e). An
        // early renewal starts that month when the current one ends.
        var purchase = new Purchase
        {
            UserId = user.Id,
            Tier = tier,
            AmountEur = expectedAmountEur,
            StripeSessionId = sessionId,
            StripeInvoiceId = session.Invoice,
            ExpiresAt = (currentPeriodEnd ?? now).AddMonths(1),
        };
        db.Purchases.Add(purchase);

        // Only the FIRST Tier3 payment advances the case to AgreementSigned
        // — a renewal must not reset an advanced case backward.
        if (tier3Case is not null && isFirstTier3Payment)
        {
            tier3Case.Status = Tier3CaseStatus.AgreementSigned;
            tier3Case.UpdatedAt = now;
        }

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Lost a race against the other path (webhook vs. redirect) for
            // the same session — the unique index rejected the insert.
            db.ChangeTracker.Clear();
            var winner = await db.Purchases.FirstAsync(p => p.StripeSessionId == sessionId);
            return await AlreadyRecordedAsync(winner, user);
        }

        await SendConfirmationAsync(user, tier, purchase, tier3Case, isFirstTier3Payment, isEarlyRenewal, priorPurchases, expectedAmountEur);
        return new(PaymentOutcome.Recorded, purchase, isEarlyRenewal);
    }

    // The Gold University success fee (Tier3Endpoints' build step 5). A
    // one-time milestone payment, not a month of access: its Purchase gets
    // an already-past ExpiresAt so it never counts as active Gold.
    public async Task<PaymentRecordResult> RecordSuccessFeeAsync(User user, string sessionId)
    {
        var existing = await db.Purchases.FirstOrDefaultAsync(p => p.StripeSessionId == sessionId);
        if (existing is not null)
        {
            return existing.UserId == user.Id
                ? new(PaymentOutcome.AlreadyRecorded, existing)
                : new(PaymentOutcome.NotForThisUser, Message: "This checkout session does not belong to your account.");
        }

        var session = await stripe.GetSessionAsync(sessionId);
        if (session is null)
        {
            return new(PaymentOutcome.StripeUnavailable, Message: "Could not verify this checkout session with Stripe.");
        }
        if (session.PaymentStatus != "paid")
        {
            return new(PaymentOutcome.NotPaid, Message: "This checkout session has not been paid.");
        }

        var tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
        if (tier3Case is null || tier3Case.SuccessFeeRequestedAt is null)
        {
            return await RejectAsync(user, PurchaseTier.Tier3, session, "Success fee paid, but none was requested for this account.");
        }
        if (!Tier3PricingCalculator.UniversitySuccessFeeApplies(tier3Case.Path))
        {
            return await RejectAsync(user, PurchaseTier.Tier3, session, "Success fee paid, but no success fee applies to this case's path.");
        }
        if (tier3Case.SuccessFeePaidAt is not null)
        {
            return await RejectAsync(user, PurchaseTier.Tier3, session, "Success fee paid a second time — likely a duplicate charge to refund.");
        }

        var expectedAmountCents = Tier3PricingCalculator.UniversitySuccessFeeEur * 100L;
        if (session.Currency?.ToLowerInvariant() != "eur" || session.AmountTotal != expectedAmountCents)
        {
            return await RejectAsync(user, PurchaseTier.Tier3, session,
                $"Paid {session.AmountTotal} {session.Currency}, expected {expectedAmountCents} eur for the success fee.");
        }

        var now = DateTime.UtcNow;
        var purchase = new Purchase
        {
            UserId = user.Id,
            Tier = PurchaseTier.Tier3,
            AmountEur = Tier3PricingCalculator.UniversitySuccessFeeEur,
            StripeSessionId = sessionId,
            StripeInvoiceId = session.Invoice,
            ExpiresAt = now.AddSeconds(-1),
        };
        db.Purchases.Add(purchase);
        tier3Case.SuccessFeePaidAt = now;
        tier3Case.Status = Tier3CaseStatus.Complete;
        tier3Case.UpdatedAt = now;

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            db.ChangeTracker.Clear();
            var winner = await db.Purchases.FirstAsync(p => p.StripeSessionId == sessionId);
            return new(PaymentOutcome.AlreadyRecorded, winner);
        }

        await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.Tier3Complete());
        return new(PaymentOutcome.Recorded, purchase);
    }

    // A paid session the webhook can't tie to any account (no account
    // reference, or the account no longer exists). Nobody to message — it
    // goes straight to the Revenue page with the payer's email from Stripe.
    public async Task LogUnmatchedAsync(StripeCheckoutSession session, PurchaseTier tier, string reason)
    {
        await AddUnrecordedAsync(null, session.CustomerDetails?.Email ?? "(no email from Stripe)", tier, session, reason);
    }

    private async Task<PaymentRecordResult> AlreadyRecordedAsync(Purchase existing, User user)
    {
        if (existing.UserId != user.Id)
        {
            // Someone else's session id replayed against this account.
            return new(PaymentOutcome.NotForThisUser, Message: "This checkout session does not belong to your account.");
        }

        // Was it stacked onto a month still running at the time?
        var renewed = await db.Purchases.AnyAsync(p =>
            p.UserId == user.Id && p.Id != existing.Id && p.Tier == existing.Tier && p.Status == PurchaseStatus.Paid
            && p.CreatedAt < existing.CreatedAt && p.ExpiresAt > existing.CreatedAt);
        return new(PaymentOutcome.AlreadyRecorded, existing, renewed);
    }

    private async Task<PaymentRecordResult> RejectAsync(User user, PurchaseTier tier, StripeCheckoutSession session, string reason)
    {
        if (await AddUnrecordedAsync(user.Id, user.Email, tier, session, reason))
        {
            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.PaymentUnrecorded());
            await emailNotifier.SendAsync(user.Id, EmailCategory.PaymentProblem, MessageTemplates.EmailPaymentProblem());
        }
        return new(PaymentOutcome.Rejected, Message: RejectedUserMessage);
    }

    // Once per Stripe session (unique index) — the redirect, a reload and
    // the webhook can all hit the same refusal. True if this call added it.
    private async Task<bool> AddUnrecordedAsync(Guid? userId, string email, PurchaseTier tier, StripeCheckoutSession session, string reason)
    {
        if (await db.UnrecordedPayments.AnyAsync(u => u.StripeSessionId == session.Id))
        {
            return false;
        }

        db.UnrecordedPayments.Add(new UnrecordedPayment
        {
            UserId = userId,
            UserEmail = email,
            StripeSessionId = session.Id,
            Tier = tier,
            AmountCents = session.AmountTotal,
            Currency = session.Currency,
            Reason = reason,
        });
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            db.ChangeTracker.Clear();
            return false;
        }

        logger.LogWarning(
            "Paid Stripe session {SessionId} for {Tier} (user {UserId}) was NOT recorded: {Reason}. Needs a manual grant or a refund.",
            session.Id, tier, userId, reason);
        return true;
    }

    private async Task SendConfirmationAsync(
        User user, PurchaseTier tier, Purchase purchase, Tier3Case? tier3Case, bool isFirstTier3Payment,
        bool isEarlyRenewal, List<Purchase> priorPurchases, int amountEur)
    {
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
            // Study B1/B2/C1/C2/C3: what was just unlocked, until when, and
            // the one thing to do first. The match count is the same one
            // /matches shows; null when there's no profile yet.
            int? matchCount = null;
            if (user.ProfileUpdatedAt is not null)
            {
                var approvedOpportunities = await db.Opportunities
                    .Where(o => o.Status == OpportunityStatus.Approved)
                    .ToListAsync();
                matchCount = MatchingService.Match(user, approvedOpportunities).Count;
            }

            // An earlier Paid purchase at this tier means it had lapsed (a
            // still-running one is the early-renewal branch above).
            var isReturning = priorPurchases.Any(p => p.Tier == tier && p.Status == PurchaseStatus.Paid);

            var welcome = tier == PurchaseTier.Tier2
                ? MessageTemplates.SilverWelcome(
                    matchCount,
                    purchase.ExpiresAt!.Value,
                    bronzeCreditEur: amountEur < Tier2PricingCalculator.FullTier2Eur
                        ? Tier2PricingCalculator.FullTier2Eur - amountEur
                        : null,
                    isReturning)
                : MessageTemplates.BronzeWelcome(matchCount, purchase.ExpiresAt!.Value, isReturning);
            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, welcome);
        }
    }

    // The end of the user's current dated month of this tier, if one is
    // still running — where an early renewal's new month starts.
    public static DateTime? CurrentPeriodEnd(IEnumerable<Purchase> purchases, PurchaseTier tier, DateTime now) =>
        purchases
            .Where(p => p.Tier == tier && p.Status == PurchaseStatus.Paid && p.ExpiresAt > now)
            .Select(p => p.ExpiresAt)
            .Max();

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
