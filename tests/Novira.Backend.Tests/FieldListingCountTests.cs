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

    // §1.6 item 4 field pages: open listings in the field only.
    [Fact]
    public void Open_listings_leave_out_a_passed_deadline_and_other_fields()
    {
        var today = new DateOnly(2026, 12, 15);
        var passed = Listing("nursing");
        passed.ApplicationDeadline = today.AddDays(-1);
        var lastDay = Listing("nursing");
        lastDay.ApplicationDeadline = today;
        var noDeadline = Listing("nursing", OpportunityPath.University);

        var open = OpportunityCountsEndpoints.OpenListingsInField(
            "nursing", [passed, lastDay, noDeadline, Listing("electrician")], today);

        Assert.Equal([lastDay, noDeadline], open);
    }

    [Theory]
    [InlineData("nursing", true)]
    [InlineData("pediatric-nursing", true)]
    [InlineData("", false)]
    [InlineData("Nursing", false)]
    [InlineData("nursing/../x", false)]
    [InlineData("nurs1ng", false)]
    public void Field_slug_check(string field, bool expected) =>
        Assert.Equal(expected, OpportunityCountsEndpoints.IsFieldSlug(field));
}
