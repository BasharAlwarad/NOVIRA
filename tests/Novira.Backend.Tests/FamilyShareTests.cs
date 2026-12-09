using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// G14: a family link only ever carries known values, never free text.
public class FamilyShareTests
{
    private static FamilyShareSnapshot Valid() => new(
        "ausbildung", "2027-08", "A2", true, "electrician", 2, 0,
        new() { ["flight"] = 200m, ["course"] = 450.5m },
        "confirmed", "ausbildung", new() { ["ausbildung"] = "strong", ["university"] = "weak" });

    [Fact]
    public void A_complete_snapshot_is_valid() => Assert.Null(FamilyShareValidator.Validate(Valid()));

    [Fact]
    public void Minimal_snapshot_is_valid() =>
        Assert.Null(FamilyShareValidator.Validate(new("university", "2027-10", null, false, null, 0, 0, null, null, null, null)));

    [Theory]
    [InlineData("employment")]
    [InlineData("<script>")]
    public void Unknown_path_is_refused(string path) =>
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { Path = path }));

    [Theory]
    [InlineData("2027-13")]
    [InlineData("27-08")]
    [InlineData("August 2027")]
    public void Bad_month_is_refused(string month) =>
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { StartMonth = month }));

    [Theory]
    [InlineData("Electrician")]
    [InlineData("call us on +20 100 000 0000")]
    [InlineData("electrician-")]
    public void Field_must_be_a_slug(string field) =>
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { OccupationField = field }));

    [Fact]
    public void Free_text_cost_keys_are_refused() =>
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { Entered = new() { ["Send €500 to this account"] = 1m } }));

    [Fact]
    public void Costs_must_be_in_range()
    {
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { Entered = new() { ["flight"] = -1m } }));
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { Entered = new() { ["flight"] = 100_001m } }));
    }

    [Fact]
    public void Counts_must_be_in_range() =>
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { Documents = 21 }));

    [Fact]
    public void Unknown_german_level_and_result_are_refused()
    {
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { GermanLevel = "native" }));
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { VerdictKind = "guaranteed" }));
        Assert.NotNull(FamilyShareValidator.Validate(Valid() with { Fit = new() { ["ausbildung"] = "100%" } }));
    }

    [Fact]
    public void Links_last_90_days() => Assert.Equal(TimeSpan.FromDays(90), FamilyShareValidator.LinkLifetime);
}
