using Novira.Backend.Endpoints;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// List | Map switch on /matches (2026-12-23): the map follows the path tab,
// so the per-state counts also come split by path.
public class MatchesMapBreakdownTests
{
    private static Opportunity Listing(OpportunityPath path, string location) => new()
    {
        Id = Guid.NewGuid(), Title = "T", Provider = "Test GmbH", Path = path, Location = location,
        OccupationField = "nursing", Status = OpportunityStatus.Approved,
    };

    [Fact]
    public void State_counts_are_split_by_path_and_add_up_to_the_total()
    {
        var matches = MatchingService.Match(new User { Email = "test@example.com", OccupationField = "nursing" },
        [
            Listing(OpportunityPath.Ausbildung, "Berlin"),
            Listing(OpportunityPath.Ausbildung, "Berlin"),
            Listing(OpportunityPath.Ausbildung, "München"),
            Listing(OpportunityPath.University, "Berlin"),
            Listing(OpportunityPath.University, "Hamburg"),
        ]);

        var byPath = MatchingEndpoints.StateBreakdownByPath(matches);

        Assert.Equal(2, byPath.Single(s => s.Path == "Ausbildung" && s.State == "Berlin").Count);
        Assert.Equal(1, byPath.Single(s => s.Path == "Ausbildung" && s.State == "Bavaria").Count);
        Assert.Equal(1, byPath.Single(s => s.Path == "University" && s.State == "Berlin").Count);
        Assert.Equal(1, byPath.Single(s => s.Path == "University" && s.State == "Hamburg").Count);
        Assert.Equal(3, MatchingEndpoints.StateBreakdown(matches).Single(s => s.State == "Berlin").Count);
        Assert.Equal(byPath.Sum(s => s.Count), MatchingEndpoints.StateBreakdown(matches).Sum(s => s.Count));
    }
}
