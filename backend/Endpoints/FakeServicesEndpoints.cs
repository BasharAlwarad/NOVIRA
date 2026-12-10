using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Endpoints;

// Routes that only exist while the stand-ins are on (TestingMode.UseFakes:
// Development + local test database + Testing:FakeExternalServices). Used by
// the API and browser tests (MVP plan §1.5, testing track, 2026-12-10).
public record TestDataCleanupRequest(List<Guid>? UserIds, List<Guid>? OpportunityIds);

public static class FakeServicesEndpoints
{
    public static void MapFakeServicesEndpoints(this IEndpointRouteBuilder app)
    {
        // Stands in for a short-lived Azure SAS read link. Blob names contain
        // the user id and a fresh GUID, like the real ones.
        app.MapGet("/dev/fake-storage/{**blobName}", (string blobName, string? download) =>
        {
            if (!FakeDocumentStorage.TryGet(Uri.UnescapeDataString(blobName), out var file))
            {
                return Results.NotFound(new { message = "No such test file." });
            }
            return Results.File(file.Bytes, file.ContentType, download);
        });

        var stripe = app.MapGroup("/dev/fake-stripe").AddEndpointFilter<AdminAuthFilter>();

        // A test registers what Stripe "knows" before it sends a signed
        // webhook event or a redirect with this session id.
        stripe.MapPost("/sessions", (StripeCheckoutSession session) =>
        {
            FakeStripeClient.Register(session);
            return Results.Ok(new { session.Id });
        });
        stripe.MapPost("/payment-links", (StripePaymentLink link) =>
        {
            FakeStripeClient.Register(link);
            return Results.Ok(new { link.Id });
        });
        stripe.MapPost("/invoices", (StripeInvoice invoice) =>
        {
            FakeStripeClient.Register(invoice);
            return Results.Ok(new { invoice.Id });
        });

        // What the stand-in "sent" to one address (newest last).
        app.MapGet("/dev/fake-email", (string to, FakeEmailOutbox outbox) => Results.Ok(outbox.For(to)))
            .AddEndpointFilter<AdminAuthFilter>();

        // Ends a test user's free trial now, so a browser test can check the
        // locked view without waiting 14 days. @example.com users only.
        app.MapPost("/dev/test-data/end-trial/{userId:guid}", async (Guid userId, AppDbContext db) =>
        {
            var user = await db.Users.FindAsync(userId);
            if (user is null || !user.Email.EndsWith("@example.com", StringComparison.Ordinal))
            {
                return Results.BadRequest(new { message = "Only @example.com test users." });
            }
            user.TrialEndsAt = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
            return Results.Ok(new { user.TrialEndsAt });
        }).AddEndpointFilter<AdminAuthFilter>();

        // Makes a test user's confirmed deletion due now (skips the 7-day
        // cooling-off), so a browser test can check that signing in then
        // finishes the deletion. @example.com users with a scheduled deletion only.
        app.MapPost("/dev/test-data/deletion-due/{userId:guid}", async (Guid userId, AppDbContext db) =>
        {
            var user = await db.Users.FindAsync(userId);
            if (user is null || !user.Email.EndsWith("@example.com", StringComparison.Ordinal) || user.DeletionScheduledFor is null)
            {
                return Results.BadRequest(new { message = "Only @example.com test users with a scheduled deletion." });
            }
            user.DeletionScheduledFor = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
            return Results.Ok(new { user.DeletionScheduledFor });
        }).AddEndpointFilter<AdminAuthFilter>();

        // Browser tests delete what they created: their @example.com users
        // (the normal permanent deletion), the payments that deletion keeps in
        // the billing archive, and their "[test]" listings, which have no
        // delete route otherwise (listings are archived, never deleted).
        // Anything else is refused, so a test can't remove real-looking data.
        app.MapPost("/dev/test-data/cleanup", async (
            TestDataCleanupRequest request, AppDbContext db, IDocumentStorage storage, ILoggerFactory loggerFactory,
            ApprovedOpportunityCache approvedCache) =>
        {
            var userIds = request.UserIds ?? [];
            var opportunityIds = request.OpportunityIds ?? [];

            var users = await db.Users.Where(u => userIds.Contains(u.Id)).ToListAsync();
            var opportunities = await db.Opportunities.Where(o => opportunityIds.Contains(o.Id)).ToListAsync();
            if (users.Any(u => !u.Email.EndsWith("@example.com", StringComparison.Ordinal))
                || opportunities.Any(o => !o.Title.StartsWith("[test]", StringComparison.Ordinal)))
            {
                return Results.BadRequest(new { message = "Only @example.com users and [test] listings can be cleaned up." });
            }

            var logger = loggerFactory.CreateLogger("TestDataCleanup");
            foreach (var user in users)
            {
                await AccountDeletionHelper.PermanentlyDeleteAsync(db, storage, logger, user);
            }
            var archived = await db.ArchivedPurchases.Where(a => userIds.Contains(a.FormerUserId)).ExecuteDeleteAsync();

            await db.MatchInteractions.Where(i => opportunityIds.Contains(i.OpportunityId)).ExecuteDeleteAsync();
            await db.MatchActivities.Where(a => opportunityIds.Contains(a.OpportunityId)).ExecuteDeleteAsync();
            await db.CvRequests.Where(r => opportunityIds.Contains(r.OpportunityId)).ExecuteDeleteAsync();
            var listings = await db.Opportunities.Where(o => opportunityIds.Contains(o.Id)).ExecuteDeleteAsync();
            approvedCache.Invalidate();

            return Results.Ok(new
            {
                users = users.Count,
                archivedPurchases = archived,
                listings,
                usersLeft = await db.Users.CountAsync(u => userIds.Contains(u.Id)),
                listingsLeft = await db.Opportunities.CountAsync(o => opportunityIds.Contains(o.Id)),
            });
        }).AddEndpointFilter<AdminAuthFilter>();
    }
}
