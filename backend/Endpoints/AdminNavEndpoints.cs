using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Endpoints;

// How many things on each admin page are waiting on the founder — feeds
// the count badges in the admin sidebar (built 2026-12-03, replacing the
// horizontally-scrolling top strip). One small endpoint rather than having
// the nav fetch four full lists on every page load, since admin pages are
// already the slowest in the app.
public record AdminNavCountsResponse(
    int Inbox,
    int Users,
    int CvRequests,
    int Tier3Cases,
    int Revenue);

public static class AdminNavEndpoints
{
    public static void MapAdminNavEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/admin/nav-counts", async (AppDbContext db) =>
        {
            // Same "who spoke last" definition InboxAdminEndpoints uses for
            // a thread needing a reply — kept in step with that page.
            var latestSenders = await db.Messages
                .GroupBy(m => m.UserId)
                .Select(g => g.OrderByDescending(m => m.CreatedAt).Select(m => m.Sender).First())
                .ToListAsync();
            var inbox = latestSenders.Count(sender => sender == MessageSender.User);

            // Users needing a look: a document waiting for review, a
            // purchase not yet marked reviewed, or a submitted CV not yet
            // marked reviewed — the same signals as the Users page's own
            // "Needs review"/"New purchase"/"CV submitted" filters.
            var usersWithPendingDocs = await db.UserDocuments
                .Where(d => d.ReviewStatus == DocumentReviewStatus.PendingReview)
                .Select(d => d.UserId)
                .Distinct()
                .ToListAsync();
            var usersWithUnreviewedPurchase = await db.Purchases
                .Where(p => p.Status == PurchaseStatus.Paid && p.ReviewedAt == null)
                .Select(p => p.UserId)
                .Distinct()
                .ToListAsync();
            var usersWithCvAwaitingReview = await db.IntakeProfiles
                .Where(i => i.Status == IntakeStatus.Submitted && i.ReviewedAt == null)
                .Select(i => i.UserId)
                .ToListAsync();
            var users = usersWithPendingDocs.Union(usersWithUnreviewedPurchase).Union(usersWithCvAwaitingReview).Count();

            var cvRequests = await db.CvRequests.CountAsync(r => r.Status == CvRequestStatus.Requested);
            var tier3Cases = await db.Tier3Cases.CountAsync(c => c.Status == Tier3CaseStatus.Requested);
            var revenue = await db.UnrecordedPayments.CountAsync(p => p.ResolvedAt == null);

            return Results.Ok(new AdminNavCountsResponse(inbox, users, cvRequests, tier3Cases, revenue));
        }).AddEndpointFilter<AdminAuthFilter>();
    }
}
