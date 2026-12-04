using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Hubs;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record Tier3CaseResponse(
    Guid Id,
    Tier3CaseStatus Status,
    bool IsPaymentOverdue,
    DesiredPath? Path,
    string? TargetOpportunityTitle,
    string? TargetOpportunityProvider,
    DateTime? AgreementSentAt,
    string? AgreementText,
    int? MonthlyAmountEur,
    DateTime? SignedAt,
    DateTime? SuccessFeeRequestedAt,
    DateTime? SuccessFeePaidAt,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    // End of the currently paid Gold month (null when none is running) —
    // lets the account page offer paying the next month early in its last
    // 7 days; an early payment stacks onto this date (PurchasesEndpoints.cs).
    DateTime? CurrentPeriodEndsAt);

public record SignAgreementRequest(string FullName);

public record VerifySuccessFeeSessionRequest(string SessionId);

// The user-facing side of Tier 3 ("full service, including applying on the
// user's behalf" — Monetization-Strategy.md §4.1 item 4). Deliberately not
// self-checkout: POST /tier3/request only ever creates a case in Requested
// status and sends a real in-app confirmation message — there is no payment
// here. The actual agreement, signature, and upfront payment happen later,
// after the real conversation Monetization-Strategy.md §4.1 requires before
// any money or signature changes hands — see Architecture.md for this
// build's own step sequencing.
public static class Tier3Endpoints
{
    public static void MapTier3Endpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/tier3").AddEndpointFilter<SessionAuthFilter>();

        group.MapGet("/my-case", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
            return Results.Ok(tier3Case is null ? null : await BuildResponseAsync(db, tier3Case));
        });

        // Create-or-return-existing, same "a double-click or a retried
        // request should be a no-op, not an error" discipline as
        // MatchActivityEndpoints' own applied-marker endpoint — the unique
        // index on UserId is what actually enforces "one case per user" at
        // the database level; this just makes a second call idempotent
        // instead of erroring on the constraint.
        group.MapPost("/request", async (
            HttpContext httpContext, AppDbContext db, IHubContext<MessagesHub> hub) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var existing = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
            if (existing is not null)
            {
                return Results.Ok(await BuildResponseAsync(db, existing));
            }

            var tier3Case = new Tier3Case { UserId = user.Id };
            db.Tier3Cases.Add(tier3Case);
            await db.SaveChangesAsync();

            // A plain, honest confirmation through the existing in-app
            // Messages channel — same mechanism CvRequestsEndpoints already
            // uses for its own "request received" notice, not a new
            // notification system. No live SignalR push to the admin side —
            // same precedent CV requests already set (the founder discovers
            // a new request by visiting the admin page, not a push).
            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.Tier3Requested());

            return Results.Ok(await BuildResponseAsync(db, tier3Case));
        });

        // Records the signature immediately — captured even if the user
        // never completes the payment that follows, since consent to the
        // agreement and payment are two separate, sequential actions (see
        // Architecture.md's "Tier 3 agreement + payment" section for why).
        // SignerIp comes from the connection, never trusted from the
        // request body. Does not change Tier3CaseStatus — that only moves
        // to AgreementSigned once payment is also verified
        // (PurchasesEndpoints.cs), so a signed-but-unpaid case doesn't look
        // further along than it actually is.
        group.MapPost("/sign-agreement", async (
            SignAgreementRequest request, HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            if (string.IsNullOrWhiteSpace(request.FullName))
            {
                return Results.BadRequest(new { message = "Please type your full legal name." });
            }

            var tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
            if (tier3Case is null || tier3Case.AgreementSentAt is null)
            {
                return Results.BadRequest(new { message = "There's no agreement waiting for your signature." });
            }

            if (tier3Case.SignedAt is not null)
            {
                return Results.Ok(await BuildResponseAsync(db, tier3Case));
            }

            tier3Case.SignedAt = DateTime.UtcNow;
            tier3Case.SignedFullName = request.FullName.Trim();
            tier3Case.SignerIp = httpContext.Connection.RemoteIpAddress?.ToString();
            tier3Case.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            return Results.Ok(await BuildResponseAsync(db, tier3Case));
        });

        // Deliberately separate from PurchasesEndpoints.cs's
        // /purchases/verify-session — that endpoint's Tier3 branch checks
        // against the frozen MonthlyAmountEur, which is wrong for this
        // second, differently-amounted charge (see TierPricing.cs's own
        // comment, written in step 3, anticipating exactly this split).
        // Still writes a Purchase row (so revenue tracking stays in one
        // table — Purchase.cs's own comment on this), but gives it an
        // already-expired ExpiresAt (see below) so it never independently
        // satisfies EffectiveTierCalculator's Tier3 check — the user's
        // actual Tier3 access comes from their monthly Purchase rows, not
        // this one-time milestone payment.
        //
        // University-only (Monetization-Strategy.md §4.2e / Legal.md §4's
        // "second follow-up"): Ausbildung has no success fee at all under
        // the path-split restructure, so there is nothing for this endpoint
        // to verify on that path — rejected outright below rather than
        // silently accepting a payment that doesn't correspond to anything
        // in the signed agreement.
        group.MapPost("/verify-success-fee-session", async (
            VerifySuccessFeeSessionRequest request,
            HttpContext httpContext,
            AppDbContext db,
            StripeCheckoutClient stripeClient,
            IHubContext<MessagesHub> hub) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            if (string.IsNullOrWhiteSpace(request.SessionId))
            {
                return Results.BadRequest(new { message = "Missing session id." });
            }

            var tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
            if (tier3Case is null || tier3Case.SuccessFeeRequestedAt is null)
            {
                return Results.BadRequest(new { message = "No success fee has been requested for this account." });
            }

            if (!Tier3PricingCalculator.UniversitySuccessFeeApplies(tier3Case.Path))
            {
                return Results.BadRequest(new { message = "No success fee applies to this case's path." });
            }

            if (tier3Case.SuccessFeePaidAt is not null)
            {
                // Idempotent — a page refresh after a successful payment
                // shouldn't error, same discipline as /purchases/verify-session.
                return Results.Ok(await BuildResponseAsync(db, tier3Case));
            }

            var existingPurchase = await db.Purchases.FirstOrDefaultAsync(p => p.StripeSessionId == request.SessionId);
            if (existingPurchase is not null && existingPurchase.UserId != user.Id)
            {
                return Results.BadRequest(new { message = "This checkout session does not belong to your account." });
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

            var expectedAmountCents = Tier3PricingCalculator.UniversitySuccessFeeEur * 100L;
            if (session.Currency?.ToLowerInvariant() != "eur" || session.AmountTotal != expectedAmountCents)
            {
                return Results.BadRequest(new { message = "The paid amount does not match the success fee." });
            }

            // Already-expired ExpiresAt, not null — see the comment above
            // this endpoint's declaration for why: this is a one-time
            // milestone payment, not a recurring access grant, so it must
            // never independently satisfy EffectiveTierCalculator's "is
            // there an active Tier3 purchase" check.
            if (existingPurchase is null)
            {
                db.Purchases.Add(new Purchase
                {
                    UserId = user.Id,
                    Tier = PurchaseTier.Tier3,
                    AmountEur = Tier3PricingCalculator.UniversitySuccessFeeEur,
                    StripeSessionId = request.SessionId,
                    StripeInvoiceId = session.Invoice,
                    ExpiresAt = DateTime.UtcNow.AddSeconds(-1),
                });
            }

            tier3Case.SuccessFeePaidAt = DateTime.UtcNow;
            tier3Case.Status = Tier3CaseStatus.Complete;
            tier3Case.UpdatedAt = DateTime.UtcNow;

            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                // Lost a race against a concurrent call verifying the same
                // session id — same idempotent outcome as above.
                return Results.Ok(await BuildResponseAsync(db, tier3Case));
            }

            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.Tier3Complete());

            return Results.Ok(await BuildResponseAsync(db, tier3Case));
        });
    }

    // Phase 4 (Monetization-Strategy.md §4.2e's "Gold mid-case handling") —
    // IsPaymentOverdue needs to know whether an active Tier3 purchase
    // exists, which this record's own fields don't carry, so building the
    // response now needs a DB round-trip rather than being a pure mapper.
    private static async Task<Tier3CaseResponse> BuildResponseAsync(AppDbContext db, Tier3Case c)
    {
        var purchases = await db.Purchases.Where(p => p.UserId == c.UserId && p.Tier == PurchaseTier.Tier3).ToListAsync();
        var overdue = Tier3PricingCalculator.IsPaymentOverdue(c.Status, c.SignedAt is not null, Tier3PricingCalculator.HasActiveTier3Purchase(purchases));
        var now = DateTime.UtcNow;
        var periodEnd = purchases
            .Where(p => p.Status == PurchaseStatus.Paid && p.ExpiresAt > now)
            .Select(p => p.ExpiresAt)
            .Max();

        return new(
            c.Id, c.Status, overdue, c.Path, c.TargetOpportunityTitle, c.TargetOpportunityProvider,
            c.AgreementSentAt, c.AgreementText, c.MonthlyAmountEur, c.SignedAt,
            c.SuccessFeeRequestedAt, c.SuccessFeePaidAt, c.CreatedAt, c.UpdatedAt, periodEnd);
    }
}
