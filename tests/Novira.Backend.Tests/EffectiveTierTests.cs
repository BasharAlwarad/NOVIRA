using Novira.Backend.Models;
using Novira.Backend.Services;
using static Novira.Backend.Tests.TestPurchases;

namespace Novira.Backend.Tests;

// What a user can see is derived from their purchases on every request;
// these pin the rules in EffectiveTierCalculator.
public class EffectiveTierTests
{
    [Fact]
    public void No_purchases_is_free() =>
        Assert.Equal(EffectiveTier.Free, EffectiveTierCalculator.Compute([]));

    [Fact]
    public void Highest_active_tier_wins()
    {
        Assert.Equal(EffectiveTier.Tier2, EffectiveTierCalculator.Compute([
            Paid(PurchaseTier.Tier1, 5, 10),
            Paid(PurchaseTier.Tier2, 15, 10),
        ]));
    }

    [Fact]
    public void Expired_access_falls_back_to_free_and_reports_the_lapse()
    {
        var purchases = new[] { Paid(PurchaseTier.Tier2, 20, -3) };
        var tier = EffectiveTierCalculator.Compute(purchases);

        Assert.Equal(EffectiveTier.Free, tier);
        Assert.Null(EffectiveTierCalculator.ComputeExpiresAt(purchases, tier));
        Assert.Equal(PurchaseTier.Tier2, EffectiveTierCalculator.ComputeLapsedTier(purchases, tier)?.Tier);
    }

    [Fact]
    public void A_long_ago_lapse_is_not_reported()
    {
        var purchases = new[] { Paid(PurchaseTier.Tier1, 5, -45) };
        Assert.Null(EffectiveTierCalculator.ComputeLapsedTier(purchases, EffectiveTier.Free));
    }

    [Fact]
    public void Legacy_purchases_never_expire()
    {
        var purchases = new[] { Legacy(PurchaseTier.Tier1, 30) };
        Assert.Equal(EffectiveTier.Tier1, EffectiveTierCalculator.Compute(purchases));
        Assert.Null(EffectiveTierCalculator.ComputeExpiresAt(purchases, EffectiveTier.Tier1));
    }

    [Fact]
    public void A_refunded_gold_purchase_leaves_bronze_access()
    {
        Assert.Equal(EffectiveTier.Tier1, EffectiveTierCalculator.Compute([Refunded(PurchaseTier.Tier3, 50)]));
    }

    [Fact]
    public void A_refunded_bronze_purchase_gives_nothing()
    {
        Assert.Equal(EffectiveTier.Free, EffectiveTierCalculator.Compute([Refunded(PurchaseTier.Tier1, 5)]));
    }

    [Fact]
    public void Expiry_is_the_latest_active_month()
    {
        var early = Paid(PurchaseTier.Tier1, 5, 5);
        var stacked = Paid(PurchaseTier.Tier1, 5, 35);
        Assert.Equal(stacked.ExpiresAt, EffectiveTierCalculator.ComputeExpiresAt([early, stacked], EffectiveTier.Tier1));
    }
}
