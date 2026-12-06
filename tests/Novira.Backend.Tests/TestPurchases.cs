using Novira.Backend.Models;

namespace Novira.Backend.Tests;

// Builds Purchase rows for the pricing/tier tests. Dates are relative to
// "now", because the calculators read DateTime.UtcNow themselves.
internal static class TestPurchases
{
    public static readonly Guid UserId = Guid.NewGuid();

    public static Purchase Paid(PurchaseTier tier, int amountEur, int expiresInDays) => new()
    {
        UserId = UserId,
        Tier = tier,
        AmountEur = amountEur,
        StripeSessionId = $"cs_test_{Guid.NewGuid():N}",
        Status = PurchaseStatus.Paid,
        ExpiresAt = DateTime.UtcNow.AddDays(expiresInDays),
    };

    // A pre-monthly-model purchase: no expiry, grandfathered permanent.
    public static Purchase Legacy(PurchaseTier tier, int amountEur)
    {
        var p = Paid(tier, amountEur, 0);
        p.ExpiresAt = null;
        return p;
    }

    public static Purchase Refunded(PurchaseTier tier, int amountEur)
    {
        var p = Paid(tier, amountEur, 30);
        p.Status = PurchaseStatus.Refunded;
        return p;
    }
}
