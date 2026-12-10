using System.Net;

namespace Novira.Backend.Tests.Integration;

// Listings are never auto-published: a new one lands Pending and reaches a
// user's matches only after an admin approves it. A passed deadline hides it.
[Collection(ApiCollection.Name)]
public class ListingApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    [TestDbFact]
    public async Task A_new_listing_is_pending_until_approved_then_matches()
    {
        var user = await SignUpAsync(); // in the trial: sees every match
        var listing = await CreateListingAsync();

        Assert.DoesNotContain(listing, await MatchIdsAsync(user));

        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(listing, "Approved")).StatusCode);
        Assert.Contains(listing, await MatchIdsAsync(user));
    }

    [TestDbFact]
    public async Task A_listing_in_another_field_does_not_match()
    {
        var user = await SignUpAsync(DefaultProfile("welding"));
        var listing = await CreateListingAsync(occupationField: "nursing");
        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(listing, "Approved")).StatusCode);

        Assert.DoesNotContain(listing, await MatchIdsAsync(user));
    }

    [TestDbFact]
    public async Task A_listing_without_an_occupation_field_cannot_be_approved()
    {
        var listing = await CreateListingAsync(occupationField: null);

        var response = await SetListingStatusAsync(listing, "Approved");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("occupation field", await MessageAsync(response));
    }

    [TestDbFact]
    public async Task A_listing_whose_deadline_has_passed_is_hidden()
    {
        var user = await SignUpAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var passed = await CreateListingAsync(deadline: today.AddDays(-1));
        var open = await CreateListingAsync(deadline: today.AddDays(30));
        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(passed, "Approved")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(open, "Approved")).StatusCode);

        var matches = await MatchIdsAsync(user);
        Assert.DoesNotContain(passed, matches);
        Assert.Contains(open, matches);
    }
}
