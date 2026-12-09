using Novira.Backend.Endpoints;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// B3 free trial (decided 2026-12-07, built 2026-12-09).
public class TrialTests
{
    private static Purchase Paid(PurchaseTier tier, int daysLeft) => new()
    {
        UserId = Guid.Empty, Tier = tier, Status = PurchaseStatus.Paid, ExpiresAt = DateTime.UtcNow.AddDays(daysLeft),
        AmountEur = 20, StripeSessionId = "cs_test",
    };

    [Fact]
    public void A_running_trial_gives_Bronze_access() =>
        Assert.Equal(EffectiveTier.Tier1, EffectiveTierCalculator.ComputeWithTrial([], DateTime.UtcNow.AddDays(3)));

    [Fact]
    public void An_ended_trial_gives_nothing() =>
        Assert.Equal(EffectiveTier.Free, EffectiveTierCalculator.ComputeWithTrial([], DateTime.UtcNow.AddMinutes(-1)));

    [Fact]
    public void No_trial_gives_nothing() =>
        Assert.Equal(EffectiveTier.Free, EffectiveTierCalculator.ComputeWithTrial([], null));

    [Fact]
    public void A_trial_never_lowers_a_paid_tier() =>
        Assert.Equal(EffectiveTier.Tier2,
            EffectiveTierCalculator.ComputeWithTrial([Paid(PurchaseTier.Tier2, 10)], DateTime.UtcNow.AddDays(3)));

    // Prices, carry-up credits and upgrade options read Compute: the trial
    // must never look like a payment there.
    [Fact]
    public void The_paid_tier_ignores_the_trial() =>
        Assert.Equal(EffectiveTier.Free, EffectiveTierCalculator.Compute([]));

    private static User Profile() => new() { Email = "test@example.com", OccupationField = "nursing" };

    private static Opportunity Listing(string title, OpportunityPath path) => new()
    {
        Id = Guid.NewGuid(), Title = title, Provider = "Test GmbH", Path = path,
        OccupationField = "nursing", Status = OpportunityStatus.Approved,
    };

    private static MatchActivity Activity(Opportunity o, MatchStatus status) => new()
    {
        UserId = Guid.Empty, OpportunityId = o.Id, OpportunityTitle = o.Title, OpportunityProvider = o.Provider,
        OpportunityPath = o.Path, Status = status,
    };

    [Fact]
    public void After_the_trial_worked_on_matches_stay_visible_and_untouched_ones_lock()
    {
        var a1 = Listing("A1", OpportunityPath.Ausbildung);
        var a2 = Listing("A2", OpportunityPath.Ausbildung);
        var a3 = Listing("A3", OpportunityPath.Ausbildung);
        var a4 = Listing("A4", OpportunityPath.Ausbildung);
        var u1 = Listing("U1", OpportunityPath.University);
        var u2 = Listing("U2", OpportunityPath.University);
        var matches = MatchingService.Match(Profile(), [a1, a2, a3, a4, u1, u2]);

        var visible = MatchingEndpoints.FreeVisibleMatches(matches,
        [
            Activity(a3, MatchStatus.Saved),
            Activity(u2, MatchStatus.Rejected),
            Activity(a4, MatchStatus.NotInterested),
        ]).Select(m => m.Title).ToHashSet();

        // Top per path (whichever ranks first) + saved + an outcome; not "Not interested".
        var topAusbildung = matches.First(m => m.Path == OpportunityPath.Ausbildung).Title;
        var topUniversity = matches.First(m => m.Path == OpportunityPath.University).Title;
        Assert.Equal(new HashSet<string> { topAusbildung, topUniversity, "A3", "U2" }, visible);
    }

    [Fact]
    public void Without_activity_a_Free_user_sees_one_match_per_path()
    {
        var matches = MatchingService.Match(Profile(),
            [Listing("A1", OpportunityPath.Ausbildung), Listing("A2", OpportunityPath.Ausbildung), Listing("U1", OpportunityPath.University)]);
        Assert.Equal(2, MatchingEndpoints.FreeVisibleMatches(matches, []).Count);
    }
}
