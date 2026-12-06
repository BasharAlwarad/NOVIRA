using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

public class Tier3CaseRuleTests
{
    [Fact]
    public void Never_overdue_without_a_signed_agreement() =>
        // The 2026-12-03 bug: an unsigned case showed "Pay €50".
        Assert.False(Tier3PricingCalculator.IsPaymentOverdue(Tier3CaseStatus.ActiveSearch, isSigned: false, hasActiveTier3Purchase: false));

    [Fact]
    public void Overdue_when_signed_in_progress_and_unpaid() =>
        Assert.True(Tier3PricingCalculator.IsPaymentOverdue(Tier3CaseStatus.ActiveSearch, isSigned: true, hasActiveTier3Purchase: false));

    [Theory]
    [InlineData(Tier3CaseStatus.Requested)]
    [InlineData(Tier3CaseStatus.Complete)]
    [InlineData(Tier3CaseStatus.Refunded)]
    public void Not_overdue_outside_the_running_case(Tier3CaseStatus status) =>
        Assert.False(Tier3PricingCalculator.IsPaymentOverdue(status, isSigned: true, hasActiveTier3Purchase: false));

    [Fact]
    public void Refunded_can_close_a_case_without_a_signature()
    {
        Assert.False(Tier3PricingCalculator.RequiresSignedAgreement(Tier3CaseStatus.Refunded));
        Assert.True(Tier3PricingCalculator.RequiresSignedAgreement(Tier3CaseStatus.AgreementSigned));
        Assert.True(Tier3PricingCalculator.RequiresSignedAgreement(Tier3CaseStatus.Complete));
    }
}
