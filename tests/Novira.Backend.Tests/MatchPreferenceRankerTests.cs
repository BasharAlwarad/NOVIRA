using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// The user's own "Not interested" reasons re-order /matches
// (docs/engineering/studies/Match-Activity-Study.md §7/§8): re-order only,
// never exclude, every moved match says why, at most one fit level down.
public class MatchPreferenceRankerTests
{
    private static readonly User Profile = new() { Email = "test@example.com", OccupationField = "nursing", GermanLevel = LanguageLevel.A2 };

    private readonly Dictionary<Guid, Opportunity> _byId = [];

    private Opportunity Listing(string title, string location = "Hamburg", Action<Opportunity>? setup = null)
    {
        var listing = new Opportunity
        {
            Title = title,
            Provider = "Test GmbH",
            Path = OpportunityPath.Ausbildung,
            OccupationField = "nursing",
            Location = location,
            Status = OpportunityStatus.Approved,
        };
        setup?.Invoke(listing);
        _byId[listing.Id] = listing;
        return listing;
    }

    private static MatchResult Result(Opportunity o, string fit = "Possible fit") =>
        new(o.Id, o.Title, o.Provider, o.Location, o.Path, fit, [], null, null,
            o.MonthlyCompensationEur, o.TuitionFeeEur, null, null, null);

    private static MatchActivity Mark(Opportunity o, MatchStatus status, string? reason) => new()
    {
        UserId = Guid.Empty, OpportunityId = o.Id, Status = status, Reason = reason,
        OpportunityTitle = o.Title, OpportunityProvider = o.Provider, OpportunityPath = o.Path,
    };

    private List<MatchResult> Apply(List<MatchResult> matches, List<MatchActivity> activity) =>
        MatchPreferenceRanker.Apply(Profile, matches, activity, _byId);

    [Fact]
    public void Without_marks_nothing_changes()
    {
        var matches = new List<MatchResult> { Result(Listing("A")), Result(Listing("B")) };
        Assert.Same(matches, Apply(matches, []));
    }

    [Fact]
    public void Two_location_hides_in_one_state_move_its_other_matches_down_with_a_note()
    {
        var hidden1 = Listing("Hidden 1", "Munich");
        var hidden2 = Listing("Hidden 2", "Nürnberg");
        var bavaria = Listing("Bavaria", "München");
        var berlin = Listing("Berlin", "Berlin");

        var ranked = Apply(
            [Result(bavaria), Result(berlin)],
            [Mark(hidden1, MatchStatus.NotInterested, "WrongLocation"), Mark(hidden2, MatchStatus.NotInterested, "WrongLocation")]);

        Assert.Equal(["Berlin", "Bavaria"], ranked.Select(m => m.Title));
        Assert.Equal("Shown lower: you've hidden 2 matches in Bavaria because of their location.", ranked[1].RankingNote);
        Assert.Null(ranked[0].RankingNote);
    }

    [Fact]
    public void One_location_hide_is_not_enough()
    {
        var hidden = Listing("Hidden", "Munich");
        var bavaria = Listing("Bavaria", "München");
        var ranked = Apply([Result(bavaria), Result(Listing("Berlin", "Berlin"))],
            [Mark(hidden, MatchStatus.NotInterested, "WrongLocation")]);
        Assert.Equal("Bavaria", ranked[0].Title);
        Assert.All(ranked, m => Assert.Null(m.RankingNote));
    }

    [Fact]
    public void A_moved_match_drops_one_fit_level_not_to_the_bottom()
    {
        var hidden1 = Listing("Hidden 1", "Munich");
        var hidden2 = Listing("Hidden 2", "Munich");
        var strongInBavaria = Listing("Strong in Bavaria", "München");
        var possible = Listing("Possible", "Berlin");
        var limited = Listing("Limited", "Berlin");

        var ranked = Apply(
            [Result(strongInBavaria, "Strong fit"), Result(possible), Result(limited, "Limited fit")],
            [Mark(hidden1, MatchStatus.NotInterested, "WrongLocation"), Mark(hidden2, MatchStatus.NotInterested, "WrongLocation")]);

        Assert.Equal(["Possible", "Strong in Bavaria", "Limited"], ranked.Select(m => m.Title));
        // The fit label describes the listing; a preference doesn't change it.
        Assert.Equal("Strong fit", ranked[1].FitLabel);
    }

    [Fact]
    public void Language_needs_three_signals_and_moves_only_matches_above_the_users_level()
    {
        var b2 = Listing("Asks B2", setup: o => o.RequiredGermanLevel = LanguageLevel.B2);
        var a1 = Listing("Asks A1", setup: o => o.RequiredGermanLevel = LanguageLevel.A1);
        var signals = new List<MatchActivity>
        {
            Mark(Listing("x"), MatchStatus.NotInterested, "LanguageTooHigh"),
            Mark(Listing("y"), MatchStatus.Rejected, "Language"),
        };

        Assert.Equal("Asks B2", Apply([Result(b2), Result(a1)], signals)[0].Title);

        signals.Add(Mark(Listing("z"), MatchStatus.NotInterested, "LanguageTooHigh"));
        var ranked = Apply([Result(b2), Result(a1)], signals);
        Assert.Equal(["Asks A1", "Asks B2"], ranked.Select(m => m.Title));
        Assert.StartsWith("Shown lower: it asks for a higher German level", ranked[1].RankingNote);
    }

    [Fact]
    public void Pay_hides_move_down_listings_paying_no_more_than_the_ones_hidden()
    {
        var hidden = Enumerable.Range(0, 3)
            .Select(i => Mark(Listing($"Hidden {i}", setup: o => o.MonthlyCompensationEur = 700 + i * 50), MatchStatus.NotInterested, "PayOrCost"))
            .ToList();
        var lowPay = Listing("Low pay", setup: o => o.MonthlyCompensationEur = 750);
        var goodPay = Listing("Good pay", setup: o => o.MonthlyCompensationEur = 1100);
        var noPay = Listing("No pay stated");

        var ranked = Apply([Result(lowPay), Result(goodPay), Result(noPay)], hidden);
        Assert.Equal(["Good pay", "No pay stated", "Low pay"], ranked.Select(m => m.Title));
        Assert.Equal("Shown lower: you've hidden 3 matches because of pay or costs, and this one's pay is similar.", ranked[2].RankingNote);
    }

    [Fact]
    public void Never_removes_a_match_and_keeps_own_field_before_related_fields()
    {
        var hidden1 = Listing("Hidden 1", "Munich");
        var hidden2 = Listing("Hidden 2", "Munich");
        var ownInBavaria = Listing("Own field in Bavaria", "München");
        var related = Result(Listing("Related", "Berlin")) with { RelatedOccupationField = "pediatric-nursing" };

        var ranked = Apply([related, Result(ownInBavaria)],
            [Mark(hidden1, MatchStatus.NotInterested, "WrongLocation"), Mark(hidden2, MatchStatus.NotInterested, "WrongLocation")]);

        Assert.Equal(["Own field in Bavaria", "Related"], ranked.Select(m => m.Title));
    }
}
