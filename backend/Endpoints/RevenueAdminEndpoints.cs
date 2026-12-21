using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Endpoints;

// Lifetime revenue across the whole app — a separate aggregate view from
// each user's own "Plan & payments" section (DocumentsAdminEndpoints.cs),
// built 2026-12-02 after the founder asked for a total-payments panel
// distinct from the per-user figure. Read-only, admin-key protected, same
// as every other admin endpoint.
public record AdminRevenueResponse(
    int TotalRevenueEur,
    int TotalRefundedEur,
    int Tier1RevenueEur,
    int Tier2RevenueEur,
    int Tier3RevenueEur,
    int PaidPurchaseCount,
    int RefundedPurchaseCount,
    int PayingUserCount,
    // Of the above, purchases kept from deleted accounts (BillingArchiveService)
    // — still real revenue, so lifetime totals don't drop when someone leaves.
    int DeletedAccountPurchaseCount);

// See UnrecordedPayment.cs — a real Stripe charge verify-session refused to
// record. Shown at the top of /admin/revenue until marked resolved.
public record AdminUnrecordedPaymentResponse(
    Guid Id,
    Guid? UserId,
    string UserEmail,
    string StripeSessionId,
    PurchaseTier Tier,
    long? AmountCents,
    string? Currency,
    string Reason,
    DateTime CreatedAt,
    DateTime? ResolvedAt);

// G15 cost overview (added 2026-12-21): what the AI interview-practice
// feedback costs, from InterviewPracticeUsages (one row per successful AI
// call; answers are never stored). Estimated from the real token counts.
public record InterviewPracticePeriod(int Answers, int People, decimal EstimatedCostUsd);
public record AdminInterviewPracticeCostResponse(
    InterviewPracticePeriod Last7Days,
    InterviewPracticePeriod Last30Days,
    InterviewPracticePeriod AllTime);

public static class RevenueAdminEndpoints
{
    public static void MapRevenueAdminEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/admin/revenue", async (AppDbContext db) =>
        {
            // Live purchases plus those archived from deleted accounts.
            var purchases = (await db.Purchases
                    .Select(p => new { p.UserId, p.Tier, p.AmountEur, p.Status })
                    .ToListAsync())
                .Concat(await db.ArchivedPurchases
                    .Select(a => new { UserId = a.FormerUserId, a.Tier, a.AmountEur, a.Status })
                    .ToListAsync())
                .ToList();
            var archivedCount = await db.ArchivedPurchases.CountAsync(a => a.Status == PurchaseStatus.Paid);

            var paid = purchases.Where(p => p.Status == PurchaseStatus.Paid).ToList();
            var refunded = purchases.Where(p => p.Status == PurchaseStatus.Refunded).ToList();

            var response = new AdminRevenueResponse(
                TotalRevenueEur: paid.Sum(p => p.AmountEur),
                TotalRefundedEur: refunded.Sum(p => p.AmountEur),
                Tier1RevenueEur: paid.Where(p => p.Tier == PurchaseTier.Tier1).Sum(p => p.AmountEur),
                Tier2RevenueEur: paid.Where(p => p.Tier == PurchaseTier.Tier2).Sum(p => p.AmountEur),
                Tier3RevenueEur: paid.Where(p => p.Tier == PurchaseTier.Tier3).Sum(p => p.AmountEur),
                PaidPurchaseCount: paid.Count,
                RefundedPurchaseCount: refunded.Count,
                PayingUserCount: paid.Select(p => p.UserId).Distinct().Count(),
                DeletedAccountPurchaseCount: archivedCount);

            return Results.Ok(response);
        }).AddEndpointFilter<AdminAuthFilter>();

        app.MapGet("/admin/interview-practice-cost", async (AppDbContext db) =>
        {
            // Small table (at most 10 rows per Silver user per day): one
            // round trip, summed here.
            var rows = await db.InterviewPracticeUsages
                .Select(u => new { u.UserId, u.CreatedAt, u.EstimatedCostUsd })
                .ToListAsync();
            var now = DateTime.UtcNow;
            InterviewPracticePeriod Since(DateTime? from)
            {
                var period = rows.Where(r => from is null || r.CreatedAt > from).ToList();
                return new InterviewPracticePeriod(
                    period.Count,
                    period.Select(r => r.UserId).Distinct().Count(),
                    period.Sum(r => r.EstimatedCostUsd));
            }

            return Results.Ok(new AdminInterviewPracticeCostResponse(
                Since(now.AddDays(-7)), Since(now.AddDays(-30)), Since(null)));
        }).AddEndpointFilter<AdminAuthFilter>();

        app.MapGet("/admin/unrecorded-payments", async (AppDbContext db) =>
        {
            var rows = await db.UnrecordedPayments
                .OrderBy(p => p.ResolvedAt != null)
                .ThenByDescending(p => p.CreatedAt)
                .ToListAsync();
            return Results.Ok(rows.Select(ToResponse));
        }).AddEndpointFilter<AdminAuthFilter>();

        // "Resolved" means the founder has handled it outside the app —
        // granted access or refunded in the Stripe dashboard. Deliberately
        // only a flag: neither of those actions is automated here.
        app.MapPost("/admin/unrecorded-payments/{id:guid}/resolve", async (Guid id, AppDbContext db) =>
        {
            var row = await db.UnrecordedPayments.FindAsync(id);
            if (row is null)
            {
                return Results.NotFound();
            }
            row.ResolvedAt ??= DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.Ok(ToResponse(row));
        }).AddEndpointFilter<AdminAuthFilter>();
    }

    private static AdminUnrecordedPaymentResponse ToResponse(UnrecordedPayment p) => new(
        p.Id, p.UserId, p.UserEmail, p.StripeSessionId, p.Tier, p.AmountCents, p.Currency, p.Reason, p.CreatedAt, p.ResolvedAt);
}
