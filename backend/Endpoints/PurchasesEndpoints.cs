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
// checks out, records a Purchase. The frontend lands back on /account with
// ?checkout_session={id} after Stripe's Payment Link redirect and calls
// this once. Since 2026-12-05 the Stripe webhook (StripeWebhookEndpoints.cs)
// records the same payment through the same PaymentRecorder, so a user who
// pays and never comes back to the redirect still gets what they paid for.
public static class PurchasesEndpoints
{
    public static void MapPurchasesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/purchases").AddEndpointFilter<SessionAuthFilter>();

        group.MapPost("/verify-session", async (
            VerifySessionRequest request,
            HttpContext httpContext,
            AppDbContext db,
            PaymentRecorder recorder) =>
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

            // The same recording path the Stripe webhook uses — whichever
            // arrives first records the payment (see PaymentRecorder).
            var result = await recorder.RecordAccessPaymentAsync(user, tier, request.SessionId);
            return result.Outcome switch
            {
                PaymentOutcome.Recorded => Results.Ok(await BuildResponseAsync(db, user.Id, alreadyProcessed: false, renewed: result.Renewed)),
                // The webhook usually records the payment before the user's
                // browser gets back here, so a recent purchase still reads
                // as a fresh confirmation; only a later revisit of the
                // redirect says "already confirmed".
                PaymentOutcome.AlreadyRecorded => Results.Ok(await BuildResponseAsync(
                    db, user.Id,
                    alreadyProcessed: result.Purchase!.CreatedAt < DateTime.UtcNow - FreshConfirmationWindow,
                    renewed: result.Renewed)),
                _ => Results.BadRequest(new { message = result.Message }),
            };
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

    private static readonly TimeSpan FreshConfirmationWindow = TimeSpan.FromMinutes(15);
}
