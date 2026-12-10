using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// Tips from the user's own match history
// (docs/engineering/studies/Match-Activity-Study.md §5, legal rules in
// MatchInsightsService): patterns need 3 marks, referral tips 1, at most 3 tips.
public class MatchInsightsTests
{
    private static User Profile(RegionFlexibility region = RegionFlexibility.OpenToAnyRegion) =>
        new() { Email = "test@example.com", OccupationField = "nursing", GermanLevel = LanguageLevel.A2, RegionFlexibility = region };

    private static MatchActivity Mark(MatchStatus status, string? reason = null) => new()
    {
        UserId = Guid.Empty, OpportunityId = Guid.NewGuid(), Status = status, Reason = reason,
        OpportunityTitle = "Listing", OpportunityProvider = "Test GmbH", OpportunityPath = OpportunityPath.Ausbildung,
    };

    private static List<MatchActivity> Marks(int count, MatchStatus status, string? reason = null) =>
        Enumerable.Range(0, count).Select(_ => Mark(status, reason)).ToList();

    private static List<MatchActivity> All(params IEnumerable<MatchActivity>[] parts) => parts.SelectMany(p => p).ToList();

    private static List<string> Ids(List<MatchActivity> activity, User? user = null, bool hasCvRequest = false,
        List<MatchResult>? matches = null, Dictionary<Guid, Opportunity>? byId = null) =>
        MatchInsightsService.Build(user ?? Profile(), activity, matches ?? [], byId ?? [], hasCvRequest, canRequestCv: false)
            .Select(i => i.Id).ToList();

    [Fact]
    public void No_history_means_no_tips() => Assert.Empty(Ids([]));

    [Fact]
    public void One_visa_rejection_refers_to_a_lawyer_and_the_official_portal()
    {
        var insight = Assert.Single(MatchInsightsService.Build(
            Profile(), [Mark(MatchStatus.Rejected, "VisaOrResidence")], [], [], false, false));
        Assert.Equal("visa:1", insight.Id);
        Assert.Contains("licensed immigration lawyer", insight.Body);
        Assert.Contains(insight.Links, l => l.Href.StartsWith("https://www.make-it-in-germany.com/"));
    }

    [Fact]
    public void A_pattern_needs_three_marks()
    {
        Assert.Empty(Ids(Marks(2, MatchStatus.NotInterested, "WrongField")));
        Assert.Equal(["field:3"], Ids(Marks(3, MatchStatus.NotInterested, "WrongField")));
    }

    [Fact]
    public void The_tip_id_changes_with_the_count_so_a_dismissed_tip_returns_only_with_more_behind_it() =>
        Assert.Equal(["field:4"], Ids(Marks(4, MatchStatus.NotInterested, "WrongField")));

    [Fact]
    public void The_location_tip_is_skipped_for_someone_who_already_wants_major_cities()
    {
        var hides = Marks(3, MatchStatus.NotInterested, "WrongLocation");
        Assert.Equal(["location:3"], Ids(hides));
        Assert.Empty(Ids(hides, Profile(RegionFlexibility.MajorCitiesOnly)));
    }

    [Fact]
    public void Path_and_pay_dismissals_give_no_tip()
    {
        Assert.Empty(Ids(All(Marks(5, MatchStatus.NotInterested, "PayOrCost"), Marks(5, MatchStatus.NotInterested, "WrongPath"))));
    }

    [Fact]
    public void The_CV_tip_needs_five_applications_three_closed_and_no_interview_or_CV_request()
    {
        var applications = All(Marks(3, MatchStatus.Rejected), Marks(2, MatchStatus.Applied));
        Assert.Equal(["cv:5"], Ids(applications));
        Assert.Empty(Ids(applications, hasCvRequest: true));
        Assert.Empty(Ids(applications.Take(4).ToList()));
        Assert.Empty(Ids(All(applications, [Mark(MatchStatus.Interview)])));
    }

    [Fact]
    public void The_language_tip_counts_current_matches_asking_more_than_the_profile()
    {
        var b2 = new Opportunity { Title = "B2", Provider = "P", Path = OpportunityPath.Ausbildung, RequiredGermanLevel = LanguageLevel.B2 };
        var a1 = new Opportunity { Title = "A1", Provider = "P", Path = OpportunityPath.Ausbildung, RequiredGermanLevel = LanguageLevel.A1 };
        var matches = new[] { b2, a1 }
            .Select(o => new MatchResult(o.Id, o.Title, o.Provider, null, o.Path, "Possible fit", [], null, null, null, null, null, null, null))
            .ToList();
        var byId = new Dictionary<Guid, Opportunity> { [b2.Id] = b2, [a1.Id] = a1 };

        var insight = Assert.Single(MatchInsightsService.Build(
            Profile(), Marks(3, MatchStatus.NotInterested, "LanguageTooHigh"), matches, byId, false, false));
        Assert.Equal("language:3", insight.Id);
        Assert.Contains("1 of your current matches ask for a higher German level than your profile shows (A2)", insight.Body);
    }

    [Fact]
    public void At_most_three_tips_with_referrals_first()
    {
        var everything = All(
            [Mark(MatchStatus.Rejected, "VisaOrResidence"), Mark(MatchStatus.Rejected, "DocumentsOrRecognition")],
            Marks(3, MatchStatus.NotInterested, "WrongField"),
            Marks(3, MatchStatus.NotInterested, "WrongLocation"));
        Assert.Equal(["visa:1", "documents:1", "field:3"], Ids(everything));
    }

    [Fact]
    public void No_tip_shows_a_percentage_or_a_chances_claim()
    {
        var everything = All(
            [Mark(MatchStatus.Rejected, "VisaOrResidence")],
            Marks(3, MatchStatus.Rejected), Marks(2, MatchStatus.Applied),
            Marks(3, MatchStatus.NotInterested, "WrongLocation"));
        foreach (var insight in MatchInsightsService.Build(Profile(), everything, [], [], false, false))
        {
            Assert.DoesNotContain("%", insight.Body);
            Assert.DoesNotContain("chance", insight.Body, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("you qualify", insight.Body, StringComparison.OrdinalIgnoreCase);
        }
    }
}
