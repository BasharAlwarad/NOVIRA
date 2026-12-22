using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// Vague Bundesagentur ad titles ("Azubi 2027") get the trade from hauptberuf
// (2026-12-22); every other title stays as the employer wrote it.
public class ListingTitleTests
{
    [Theory]
    [InlineData("Azubi 2027", "Koch/Köchin", "Ausbildung 2027: Koch/Köchin")]
    [InlineData("Ausbildung 2027", "Industriemechaniker/in", "Ausbildung 2027: Industriemechaniker/in")]
    [InlineData("Ausbildung 2027 - Praktikum möglich", "Elektroniker/in - Energie- und Gebäudetechnik", "Ausbildung 2027: Elektroniker/in - Energie- und Gebäudetechnik")]
    [InlineData("Auszubildende (m/w/d)", "Fachkraft - Küche", "Ausbildung: Fachkraft - Küche")]
    [InlineData("Ausbildungsplatz ab 2027 (w/m/d)", "Metallbauer/in", "Ausbildung 2027: Metallbauer/in")]
    public void A_vague_title_is_built_from_the_occupation(string adTitle, string hauptberuf, string expected) =>
        Assert.Equal(expected, ListingTitle.Build(adTitle, hauptberuf));

    [Theory]
    [InlineData("AUSBILDUNG 2027: Koch/Köchin (m/w/d)")]
    [InlineData("Elektroniker/in für Energie- und Gebäudetechnik (m/w/d) - 2027")]
    [InlineData("Duales Studium Elektrotechnik (B.Eng.)")]
    [InlineData("Ausbildung zur Fachkraft für Metalltechnik (m/w/d)")]
    public void A_title_that_names_the_trade_is_kept(string adTitle) =>
        Assert.Equal(adTitle, ListingTitle.Build(adTitle, "Something else/in"));

    [Fact]
    public void Without_an_occupation_the_ad_title_is_kept() =>
        Assert.Equal("Azubi 2027", ListingTitle.Build("Azubi 2027", null));

    [Fact]
    public void Without_any_title_the_occupation_is_used() =>
        Assert.Equal("Ausbildung: Koch/Köchin", ListingTitle.Build(null, "Koch/Köchin"));

    [Fact]
    public void With_neither_the_old_fallback_stays() =>
        Assert.Equal("Ausbildung position", ListingTitle.Build(null, null));
}

// The sync leaves out places whose start date has passed (2026-12-22).
public class SyncStartDateTests
{
    private static readonly DateOnly Today = new(2026, 12, 22);

    private static JobsucheListing Listing(string? von) =>
        new("ref", "Koch/Köchin", "Firma", "Koch/Köchin", von is null ? null : new JobsucheZeitraum(von), null, null);

    [Theory]
    [InlineData("2026-12-21", true)]
    [InlineData("2026-12-22", false)]
    [InlineData("2027-08-01", false)]
    [InlineData(null, false)]
    [InlineData("not a date", false)]
    public void A_listing_is_skipped_only_when_its_start_is_before_today(string? von, bool skipped) =>
        Assert.Equal(skipped, OpportunitySyncService.StartHasPassed(Listing(von), Today));
}
