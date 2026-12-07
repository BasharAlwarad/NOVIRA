using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// "Fields you'd like to move into" (docs/engineering/studies/Matching-Algorithm-Study.md §10, 2026-12-06).
public class TargetFieldMatchingTests
{
    private static User Profile(string background, params string[] targets) => new()
    {
        Email = "test@example.com",
        OccupationField = background,
        TargetOccupationFields = [.. targets],
    };

    private static Opportunity Listing(string field, string title, OpportunityPath path = OpportunityPath.Ausbildung,
        EducationLevel? minEducation = null) => new()
    {
        Title = title,
        Provider = "Test GmbH",
        Path = path,
        OccupationField = field,
        MinEducationLevel = minEducation,
        Status = OpportunityStatus.Approved,
    };

    [Fact]
    public void A_field_to_move_into_matches_and_is_marked()
    {
        var match = Assert.Single(MatchingService.Match(Profile("civil-engineering", "nursing"), [Listing("nursing", "Pflege")]));
        Assert.Equal("nursing", match.TargetOccupationField);
        Assert.Null(match.RelatedOccupationField);
        Assert.Contains(match.Factors, f => f.Label == "In a field you'd like to move into");
    }

    [Fact]
    public void Order_is_own_field_then_fields_to_move_into_then_related()
    {
        var matches = MatchingService.Match(Profile("electrician", "nursing"), [
            Listing("elderly-care", "Altenpflege"),        // related to the target
            Listing("electronics-technician", "Elektroniker"), // related to the background
            Listing("nursing", "Pflege"),                  // target
            Listing("electrician", "Elektriker"),          // background
        ]);
        Assert.Equal("Elektriker", matches[0].Title);
        Assert.Equal("Pflege", matches[1].Title);
        Assert.Equal(["Altenpflege", "Elektroniker"], matches.Skip(2).Select(m => m.Title).Order());
        Assert.All(matches.Skip(2), m => Assert.NotNull(m.RelatedOccupationField));
    }

    [Fact]
    public void A_verified_background_never_overrides_a_field_to_move_into()
    {
        var profile = Profile("nursing", "nursing");
        profile.OccupationField = "civil-engineering";
        profile.TargetOccupationFields = ["nursing"];
        profile.VerifiedOccupationField = "civil-engineering";
        Assert.Single(MatchingService.Match(profile, [Listing("nursing", "Pflege")]));
    }

    [Fact]
    public void A_field_to_move_into_never_opens_a_masters_programme()
    {
        var profile = Profile("civil-engineering", "software-development");
        profile.HighestEducation = EducationLevel.Bachelors;
        var masters = Listing("software-development", "M.Sc. Informatik", OpportunityPath.University, EducationLevel.Bachelors);
        var bachelors = Listing("software-development", "B.Sc. Informatik", OpportunityPath.University, EducationLevel.HighSchool);
        Assert.Equal(["B.Sc. Informatik"], MatchingService.Match(profile, [masters, bachelors]).Select(m => m.Title));
    }

    [Fact]
    public void Without_fields_to_move_into_nothing_changes() =>
        Assert.Empty(MatchingService.Match(Profile("civil-engineering"), [Listing("nursing", "Pflege")]));

    [Fact]
    public void Clean_keeps_only_real_distinct_fields_other_than_the_background_and_at_most_three() =>
        Assert.Equal(
            ["nursing", "welding", "banking"],
            ProfileSnapshotExtensions.CleanTargetFields(
                ["nursing", "not-a-field", "other", "civil-engineering", "nursing", "welding", "banking", "baking"],
                "civil-engineering"));
}
