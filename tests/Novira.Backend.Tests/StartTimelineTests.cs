using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// G9 (2026-12-10): a listing whose start date has already passed still
// matches (it may take a later start), but it must never be described as
// "matching your preferred timeline" — the match card flags it instead.
public class StartTimelineTests
{
    private static User Profile() => new()
    {
        Email = "test@example.com",
        OccupationField = "welding",
        StartTimeline = StartTimeline.AsSoonAsPossible,
    };

    private static Opportunity Listing(DateOnly start) => new()
    {
        Title = "Metallbauer",
        Provider = "Test GmbH",
        Path = OpportunityPath.Ausbildung,
        OccupationField = "welding",
        Status = OpportunityStatus.Approved,
        StartDate = start,
    };

    private static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow);

    private static bool HasTimelineFactor(MatchResult match) =>
        match.Factors.Any(f => f.Label.Contains("matching your preferred timeline"));

    [Fact]
    public void A_passed_start_date_still_matches_but_not_as_on_timeline()
    {
        var match = Assert.Single(MatchingService.Match(Profile(), [Listing(Today.AddMonths(-4))]));
        Assert.False(HasTimelineFactor(match));
    }

    [Fact]
    public void A_start_within_six_months_matches_as_soon_as_possible()
    {
        var match = Assert.Single(MatchingService.Match(Profile(), [Listing(Today.AddMonths(3))]));
        Assert.True(HasTimelineFactor(match));
    }
}
