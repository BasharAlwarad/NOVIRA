using Novira.Backend.Models;
using Novira.Backend.Services;
using static Novira.Backend.Tests.TestPurchases;

namespace Novira.Backend.Tests;

// The amounts every Stripe payment is checked against. A wrong number here
// means real payments get rejected (or the wrong amount accepted), so
// these pin the prices in docs/product/Monetization-Strategy.md §4.2e.
public class PricingTests
{
    [Fact]
    public void Flat_prices_match_the_payment_links()
    {
        Assert.Equal(5, TierPricing.GetExpectedAmountEur(PurchaseTier.Tier1));
        Assert.Equal(20, TierPricing.GetExpectedAmountEur(PurchaseTier.Tier2));
        Assert.Equal(50, TierPricing.GetExpectedAmountEur(PurchaseTier.Tier3));
        Assert.Equal(Tier2PricingCalculator.FullTier2Eur, TierPricing.GetExpectedAmountEur(PurchaseTier.Tier2));
        Assert.Equal(Tier3PricingCalculator.FullGoldMonthlyEur, TierPricing.GetExpectedAmountEur(PurchaseTier.Tier3));
    }

    [Fact]
    public void Silver_is_full_price_without_an_active_bronze()
    {
        Assert.Equal(20, Tier2PricingCalculator.GetExpectedAmountEur([]));
        Assert.Equal(20, Tier2PricingCalculator.GetExpectedAmountEur([Paid(PurchaseTier.Tier1, 5, -1)]));
        Assert.Equal(20, Tier2PricingCalculator.GetExpectedAmountEur([Refunded(PurchaseTier.Tier1, 5)]));
    }

    [Fact]
    public void Silver_credits_an_active_bronze_payment()
    {
        Assert.Equal(15, Tier2PricingCalculator.GetExpectedAmountEur([Paid(PurchaseTier.Tier1, 5, 10)]));
        Assert.Equal(15, Tier2PricingCalculator.GetExpectedAmountEur([Legacy(PurchaseTier.Tier1, 5)]));
    }

    [Theory]
    [InlineData(new int[0], 50)]           // Free
    [InlineData(new[] { 5 }, 45)]          // Bronze
    [InlineData(new[] { 0, 20 }, 30)]      // Silver at full price
    [InlineData(new[] { 5, 15 }, 30)]      // Bronze → Silver → Gold (the 2026-12-03 bug: quoted €35)
    public void Gold_first_month_credits_active_lower_tiers(int[] bronzeThenSilver, int expected)
    {
        var purchases = new List<Purchase>();
        if (bronzeThenSilver.Length > 0 && bronzeThenSilver[0] > 0) purchases.Add(Paid(PurchaseTier.Tier1, bronzeThenSilver[0], 10));
        if (bronzeThenSilver.Length > 1) purchases.Add(Paid(PurchaseTier.Tier2, bronzeThenSilver[1], 10));

        Assert.Equal(expected, Tier3PricingCalculator.GetMonthlyAmountEur(purchases));
    }

    [Fact]
    public void Gold_ignores_expired_and_refunded_lower_tiers()
    {
        Assert.Equal(50, Tier3PricingCalculator.GetMonthlyAmountEur([
            Paid(PurchaseTier.Tier2, 20, -2),
            Refunded(PurchaseTier.Tier1, 5),
        ]));
    }

    [Fact]
    public void Gold_credit_never_exceeds_the_silver_price()
    {
        // A parallel Bronze and full-price Silver would be €25 of credit;
        // capped at €20 so the result stays on a real Payment Link (€30).
        Assert.Equal(30, Tier3PricingCalculator.GetMonthlyAmountEur([
            Paid(PurchaseTier.Tier1, 5, 10),
            Paid(PurchaseTier.Tier2, 20, 10),
        ]));
    }

    [Fact]
    public void Every_possible_gold_amount_has_a_payment_link()
    {
        int[] links = [50, 45, 30];
        int[][] cases = [[], [5], [0, 20], [5, 15], [5, 20]];
        foreach (var c in cases)
        {
            var purchases = new List<Purchase>();
            if (c.Length > 0 && c[0] > 0) purchases.Add(Paid(PurchaseTier.Tier1, c[0], 10));
            if (c.Length > 1) purchases.Add(Paid(PurchaseTier.Tier2, c[1], 10));
            Assert.Contains(Tier3PricingCalculator.GetMonthlyAmountEur(purchases), links);
        }
    }

    [Fact]
    public void Success_fee_is_university_only()
    {
        Assert.True(Tier3PricingCalculator.UniversitySuccessFeeApplies(DesiredPath.University));
        Assert.False(Tier3PricingCalculator.UniversitySuccessFeeApplies(DesiredPath.Ausbildung));
        Assert.False(Tier3PricingCalculator.UniversitySuccessFeeApplies(null));
        Assert.Equal(2000, Tier3PricingCalculator.UniversitySuccessFeeEur);
    }
}
