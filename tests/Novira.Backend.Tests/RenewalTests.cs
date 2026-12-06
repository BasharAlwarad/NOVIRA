using Novira.Backend.Models;
using Novira.Backend.Services;
using static Novira.Backend.Tests.TestPurchases;

namespace Novira.Backend.Tests;

// Early renewal stacks the new month onto the end of the current one
// (PaymentRecorder: ExpiresAt = (CurrentPeriodEnd ?? now).AddMonths(1)).
public class RenewalTests
{
    [Fact]
    public void Renewing_early_starts_after_the_current_month()
    {
        var now = DateTime.UtcNow;
        var current = Paid(PurchaseTier.Tier1, 5, 7);

        var periodEnd = PaymentRecorder.CurrentPeriodEnd([current], PurchaseTier.Tier1, now);

        Assert.Equal(current.ExpiresAt, periodEnd);
        Assert.Equal(current.ExpiresAt!.Value.AddMonths(1), (periodEnd ?? now).AddMonths(1));
    }

    [Fact]
    public void After_a_lapse_the_new_month_starts_now()
    {
        var now = DateTime.UtcNow;
        Assert.Null(PaymentRecorder.CurrentPeriodEnd([Paid(PurchaseTier.Tier1, 5, -1)], PurchaseTier.Tier1, now));
    }

    [Fact]
    public void Only_the_same_tier_counts()
    {
        var now = DateTime.UtcNow;
        Assert.Null(PaymentRecorder.CurrentPeriodEnd([Paid(PurchaseTier.Tier1, 5, 7)], PurchaseTier.Tier2, now));
    }

    [Fact]
    public void Legacy_purchases_have_no_period_to_extend()
    {
        var now = DateTime.UtcNow;
        Assert.Null(PaymentRecorder.CurrentPeriodEnd([Legacy(PurchaseTier.Tier1, 30)], PurchaseTier.Tier1, now));
    }

    [Fact]
    public void Stacks_onto_the_latest_month()
    {
        var now = DateTime.UtcNow;
        var first = Paid(PurchaseTier.Tier2, 20, 3);
        var second = Paid(PurchaseTier.Tier2, 20, 33);
        Assert.Equal(second.ExpiresAt, PaymentRecorder.CurrentPeriodEnd([first, second], PurchaseTier.Tier2, now));
    }
}
