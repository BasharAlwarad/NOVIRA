using System.Text.RegularExpressions;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// Related-field matching (docs/engineering/studies/Matching-Algorithm-Study.md §9, 2026-12-06).
public class RelatedFieldMatchingTests
{
    private static User Profile(string field) => new() { Email = "test@example.com", OccupationField = field };

    private static Opportunity Listing(string field, string title, OpportunityPath path = OpportunityPath.Ausbildung,
        EducationLevel? minEducation = null, LanguageLevel? german = null) => new()
    {
        Title = title,
        Provider = "Test GmbH",
        Path = path,
        OccupationField = field,
        MinEducationLevel = minEducation,
        RequiredGermanLevel = german,
        Status = OpportunityStatus.Approved,
    };

    [Fact]
    public void A_related_field_matches_and_says_which_field()
    {
        var match = Assert.Single(MatchingService.Match(Profile("pediatric-nursing"), [Listing("nursing", "Pflegefachfrau")]));
        Assert.Equal("nursing", match.RelatedOccupationField);
    }

    [Fact]
    public void An_exact_match_carries_no_related_field() =>
        Assert.Null(Assert.Single(MatchingService.Match(Profile("nursing"), [Listing("nursing", "Pflege")])).RelatedOccupationField);

    [Fact]
    public void Relation_works_both_ways() =>
        Assert.Single(MatchingService.Match(Profile("nursing"), [Listing("pediatric-nursing", "Kinderkrankenpflege")]));

    [Fact]
    public void Unrelated_fields_in_the_same_broad_category_do_not_match() =>
        Assert.Empty(MatchingService.Match(Profile("nursing"), [Listing("dental-technician", "Zahntechniker")]));

    [Fact]
    public void Related_matches_come_after_every_exact_match_even_with_a_higher_score()
    {
        var profile = Profile("electrician");
        profile.GermanLevel = LanguageLevel.C1;
        var matches = MatchingService.Match(profile, [
            // Related, scores +2 for meeting the German level.
            Listing("electronics-technician", "Elektroniker", german: LanguageLevel.B1),
            // Exact: +2 for the field, -1 for German below C1Plus = 1 — still listed first.
            Listing("electrician", "Elektriker", german: LanguageLevel.C1Plus),
        ]);
        Assert.Equal(["Elektriker", "Elektroniker"], matches.Select(m => m.Title));
    }

    [Fact]
    public void A_related_match_is_never_labelled_strong_fit()
    {
        var profile = Profile("data-cybersecurity");
        profile.GermanLevel = LanguageLevel.C1;
        profile.EnglishLevel = LanguageLevel.Advanced;
        var related = Listing("software-development", "Informatik B.Sc.", OpportunityPath.University, german: LanguageLevel.B2);
        related.RequiredEnglishLevel = LanguageLevel.B2;
        related.TuitionFeeEur = 0; // +2 +2 +1 = 5, would be "Strong fit"
        Assert.Equal("Possible fit", Assert.Single(MatchingService.Match(profile, [related])).FitLabel);
    }

    [Fact]
    public void A_masters_programme_only_matches_the_exact_field()
    {
        var profile = Profile("data-cybersecurity");
        profile.HighestEducation = EducationLevel.Bachelors;
        var masters = Listing("software-development", "M.Sc. Informatik", OpportunityPath.University, EducationLevel.Bachelors);
        var bachelors = Listing("software-development", "B.Sc. Informatik", OpportunityPath.University, EducationLevel.HighSchool);
        Assert.Equal(["B.Sc. Informatik"], MatchingService.Match(profile, [masters, bachelors]).Select(m => m.Title));
    }

    [Fact]
    public void Ranker_keeps_related_matches_after_exact_ones()
    {
        var profile = Profile("nursing");
        var exact = Listing("nursing", "Pflege Bayern");
        exact.Location = "München";
        var related = Listing("elderly-care", "Altenpflege");
        var hiddenA = Listing("nursing", "Hidden A"); hiddenA.Location = "Nürnberg";
        var hiddenB = Listing("nursing", "Hidden B"); hiddenB.Location = "München";
        foreach (var o in new[] { exact, related, hiddenA, hiddenB }) o.Id = Guid.NewGuid();
        MatchActivity Hide(Opportunity o) => new()
        {
            UserId = Guid.Empty, OpportunityId = o.Id, OpportunityTitle = o.Title, OpportunityProvider = o.Provider,
            OpportunityPath = o.Path, Status = MatchStatus.NotInterested, Reason = "WrongLocation",
        };
        var activity = new List<MatchActivity> { Hide(hiddenA), Hide(hiddenB) };
        var ranked = MatchPreferenceRanker.Apply(profile, MatchingService.Match(profile, [related, exact]),
            activity, new[] { exact, related, hiddenA, hiddenB }.ToDictionary(o => o.Id));
        // The exact match is moved down for its location, but stays above the related one.
        Assert.Equal(["Pflege Bayern", "Altenpflege"], ranked.Select(m => m.Title));
        Assert.NotNull(ranked[0].RankingNote);
    }

    // Engineering degree ↔ trades (founder decision 2026-12-07).
    [Theory]
    [InlineData("mechanical-engineering", "industrial-mechanic")]
    [InlineData("mechanical-engineering", "mechatronics-technician")]
    [InlineData("electrical-engineering", "electrician")]
    [InlineData("electrical-engineering", "electronics-technician")]
    public void An_engineering_degree_matches_its_closest_trades_both_ways(string degree, string trade)
    {
        Assert.Equal(trade, Assert.Single(MatchingService.Match(Profile(degree), [Listing(trade, "Ausbildung")])).RelatedOccupationField);
        Assert.Single(MatchingService.Match(Profile(trade), [Listing(degree, "Duales Studium", OpportunityPath.University)]));
    }

    [Fact]
    public void The_engineering_pairs_do_not_link_the_trades_to_each_other()
    {
        Assert.False(RelatedOccupationFields.AreRelated("industrial-mechanic", "mechatronics-technician"));
        Assert.False(RelatedOccupationFields.AreRelated("electrician", "mechanical-engineering"));
        Assert.False(RelatedOccupationFields.AreRelated("mechanical-engineering", "electrical-engineering"));
    }

    [Fact]
    public void Every_field_in_the_groups_exists_in_the_frontend_taxonomy()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "frontend", "src", "types", "assessment.ts")))
        {
            dir = dir.Parent;
        }
        Assert.NotNull(dir);
        var source = File.ReadAllText(Path.Combine(dir!.FullName, "frontend", "src", "types", "assessment.ts"));
        var enumBody = Regex.Match(source, @"export enum OccupationField \{(.*?)\n\}", RegexOptions.Singleline).Groups[1].Value;
        var keys = Regex.Matches(enumBody, @"=\s*'([a-z-]+)'").Select(m => m.Groups[1].Value).ToHashSet();
        Assert.True(keys.Count > 100);
        Assert.All(RelatedOccupationFields.All, field => Assert.Contains(field, keys));
    }
}
