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

    // §1.6 item 4 field pages: only approved, open listings in the field count.
    [TestDbFact]
    public async Task The_field_count_counts_only_approved_open_listings_in_that_field()
    {
        var before = await FieldCountAsync("nursing");
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var approved = await CreateListingAsync(occupationField: "nursing", deadline: today.AddDays(30));
        await CreateListingAsync(occupationField: "nursing"); // stays Pending
        var passed = await CreateListingAsync(occupationField: "nursing", deadline: today.AddDays(-1));
        var otherField = await CreateListingAsync(occupationField: "welding");
        foreach (var id in new[] { approved, passed, otherField })
        {
            Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(id, "Approved")).StatusCode);
        }

        Assert.Equal(before + 1, await FieldCountAsync("nursing"));
        Assert.Equal(HttpStatusCode.BadRequest, (await Client.GetAsync("/opportunity-counts/by-field/Nursing")).StatusCode);
    }

    private async Task<int> FieldCountAsync(string field)
    {
        var response = await Client.GetAsync($"/opportunity-counts/by-field/{field}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await ReadJsonAsync(response);
        Assert.Equal(field, body["field"]!.GetValue<string>());
        return body["ausbildungCount"]!.GetValue<int>();
    }
}
