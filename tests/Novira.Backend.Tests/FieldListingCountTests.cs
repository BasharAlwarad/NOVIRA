using Novira.Backend.Endpoints;
using Novira.Backend.Models;

namespace Novira.Backend.Tests;

// G11 career outlook (2026-12-09): approved listings in the user's own field.
public class FieldListingCountTests
{
    private static Opportunity Listing(string? field, OpportunityPath path = OpportunityPath.Ausbildung) => new()
    {
        Title = "Test",
        Provider = "Test GmbH",
        Path = path,
        OccupationField = field,
    };

    private static readonly Opportunity[] Approved =
    [
        Listing("electrician"),
        Listing("electrician", OpportunityPath.University),
        Listing("nursing"),
        Listing(null),
    ];

    [Fact]
    public void Counts_every_path_in_the_field() =>
        Assert.Equal(2, OpportunityCountsEndpoints.FieldListingCount("electrician", Approved));

    [Fact]
    public void A_field_without_listings_is_zero() =>
        Assert.Equal(0, OpportunityCountsEndpoints.FieldListingCount("culinary-arts", Approved));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void No_field_gives_null(string? field) =>
        Assert.Null(OpportunityCountsEndpoints.FieldListingCount(field, Approved));
}
