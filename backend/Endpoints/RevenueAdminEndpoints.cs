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
    int PayingUserCount);

public static class RevenueAdminEndpoints
{
    public static void MapRevenueAdminEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/admin/revenue", async (AppDbContext db) =>
        {
            var purchases = await db.Purchases.ToListAsync();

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
                PayingUserCount: paid.Select(p => p.UserId).Distinct().Count());

            return Results.Ok(response);
        }).AddEndpointFilter<AdminAuthFilter>();
    }
}
