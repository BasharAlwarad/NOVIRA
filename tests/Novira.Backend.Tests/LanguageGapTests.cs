using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// G2 language path (2026-12-09): which languages a listing asks for that the
// user hasn't reached yet. Same comparison as the matcher's language factors.
public class LanguageGapTests
{
    private static Opportunity Listing(LanguageLevel? german = null, LanguageLevel? english = null) => new()
    {
        Title = "Elektroniker",
        Provider = "Test GmbH",
        Path = OpportunityPath.Ausbildung,
        RequiredGermanLevel = german,
        RequiredEnglishLevel = english,
    };

    private static User Person(LanguageLevel? german = null, LanguageLevel? english = null) =>
        new() { Email = "t@example.test", GermanLevel = german, EnglishLevel = english };

    [Fact]
    public void Nothing_asked_means_no_gap() =>
        Assert.Empty(MatchingService.LanguageGapsFor(Person(LanguageLevel.A1), Listing()));

    [Fact]
    public void Met_level_means_no_gap() =>
        Assert.Empty(MatchingService.LanguageGapsFor(Person(LanguageLevel.B2), Listing(german: LanguageLevel.B1)));

    [Fact]
    public void Below_level_is_a_gap_with_both_levels()
    {
        var gap = Assert.Single(MatchingService.LanguageGapsFor(Person(LanguageLevel.A2), Listing(german: LanguageLevel.B1)));
        Assert.Equal(new LanguageGap("German", LanguageLevel.B1, LanguageLevel.A2), gap);
    }

    [Fact]
    public void No_level_given_is_a_gap_with_null()
    {
        var gap = Assert.Single(MatchingService.LanguageGapsFor(Person(), Listing(english: LanguageLevel.B2)));
        Assert.Equal(new LanguageGap("English", LanguageLevel.B2, null), gap);
    }

    [Fact]
    public void Verified_level_wins_over_self_reported()
    {
        var person = Person(LanguageLevel.A2);
        person.VerifiedGermanLevel = LanguageLevel.B1;
        Assert.Empty(MatchingService.LanguageGapsFor(person, Listing(german: LanguageLevel.B1)));
    }

    [Fact]
    public void Both_languages_can_be_gaps()
    {
        var gaps = MatchingService.LanguageGapsFor(
            Person(LanguageLevel.A1, LanguageLevel.Beginner), Listing(LanguageLevel.B1, LanguageLevel.B2));
        Assert.Equal(["German", "English"], gaps.Select(g => g.Language));
    }
}
