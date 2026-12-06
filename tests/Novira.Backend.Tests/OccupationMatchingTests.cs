using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// The occupation filter (fixed 2026-12-06): an untagged listing used to
// match every user, so half the live Ausbildung listings showed up for
// everyone regardless of the field they picked.
public class OccupationMatchingTests
{
    private static User Profile(string field) => new() { Email = "test@example.com", OccupationField = field };

    private static Opportunity Listing(string? field, string title = "Test listing") => new()
    {
        Title = title,
        Provider = "Test GmbH",
        Path = OpportunityPath.Ausbildung,
        OccupationField = field,
        Status = OpportunityStatus.Approved,
    };

    [Fact]
    public void An_untagged_listing_matches_nobody() =>
        Assert.Empty(MatchingService.Match(Profile("civil-engineering"), [Listing(null)]));

    [Fact]
    public void Only_listings_in_the_users_field_match()
    {
        var matches = MatchingService.Match(Profile("welding"), [
            Listing("welding", "Metallbauer"),
            Listing("nursing", "Pflegefachfrau"),
            Listing(null, "Florist"),
        ]);
        Assert.Equal(["Metallbauer"], matches.Select(m => m.Title));
    }

    [Fact]
    public void A_verified_field_wins_over_the_self_reported_one()
    {
        var profile = Profile("nursing");
        profile.VerifiedOccupationField = "welding";
        Assert.Single(MatchingService.Match(profile, [Listing("welding")]));
    }
}

// Real `hauptberuf` values from the Bundesagentur API.
public class OccupationFieldMapperTests
{
    [Theory]
    [InlineData("Zerspanungsmechaniker/in", "toolmaking-precision-mechanic")]
    [InlineData("Konstruktionsmechaniker/in", "welding")]
    [InlineData("Metallbauer/in - Konstruktionstechnik", "welding")]
    [InlineData("Maschinen- und Anlagenführer/in - Metall-, Kunststofftechnik", "industrial-mechanic")]
    [InlineData("Fachkraft - Metalltechnik - Montagetechnik", "industrial-mechanic")]
    [InlineData("Klempner/in", "plumbing-heating")]
    [InlineData("Bodenleger/in", "floor-laying-tiling")]
    [InlineData("Florist/in", "horticulture-gardening")]
    [InlineData("Fachkraft - Küche", "culinary-arts")]
    [InlineData("Verwaltungsfachangestellte/r - Kommunalverwaltung", "office-administration")]
    [InlineData("Kaufmann/-frau - Versicherungen und Finanzanlagen", "insurance-finance")]
    // Earlier collisions that must still resolve to the specific trade.
    [InlineData("Kfz-Mechatroniker/in - PKW-Technik", "automotive-mechatronics")]
    [InlineData("IT-Systemelektroniker/in", "it-support-networking")]
    [InlineData("Fahrzeuglackierer/in", "vehicle-bodywork-paint")]
    [InlineData("Industriemechaniker/in", "industrial-mechanic")]
    public void Maps_real_job_names(string hauptberuf, string expected) =>
        Assert.Equal(expected, OccupationFieldMapper.Map(hauptberuf));

    [Theory]
    [InlineData("Chemikant/in")]
    [InlineData("Werkstoffprüfer/in - Metalltechnik")]
    [InlineData("Gießereimechaniker/in")]
    public void Leaves_trades_without_an_honest_field_untagged(string hauptberuf) =>
        Assert.Null(OccupationFieldMapper.Map(hauptberuf));
}
