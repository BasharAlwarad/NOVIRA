using System.Net;

namespace Novira.Backend.Tests.Integration;

// Bulk listing review (2026-12-21, MVP plan §1.4 G1): the same rules as one
// at a time — only Pending rows change, approving needs an occupation field,
// and an approved listing reaches matching users.
[Collection(ApiCollection.Name)]
public class BulkListingReviewApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private Task<HttpResponseMessage> BulkAsync(IEnumerable<Guid> ids, string status, string? key = NoviraApiFactory.AdminKey) =>
        AdminAsync(HttpMethod.Post, "/admin/opportunities/bulk-status", new { ids, status }, key);

    [TestDbFact]
    public async Task Approves_pending_listings_and_skips_the_ones_it_must_not_change()
    {
        var user = await SignUpAsync(DefaultProfile("welding")); // in the trial: sees every match
        var a = await CreateListingAsync();
        var b = await CreateListingAsync();
        var noField = await CreateListingAsync(occupationField: null);
        var denied = await CreateListingAsync();
        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(denied, "Denied")).StatusCode);
        var unknown = Guid.NewGuid();

        var response = await BulkAsync([a, b, noField, denied, unknown], "Approved");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await ReadJsonAsync(response);

        var updated = body["updated"]!.AsArray().Select(u => Guid.Parse(u!["id"]!.GetValue<string>())).ToHashSet();
        Assert.True(updated.SetEquals([a, b]));
        Assert.All(body["updated"]!.AsArray(), u => Assert.Equal("Approved", u!["status"]!.GetValue<string>()));

        var skipped = body["skipped"]!.AsArray().ToDictionary(
            s => Guid.Parse(s!["id"]!.GetValue<string>()), s => s!["reason"]!.GetValue<string>());
        Assert.Equal(3, skipped.Count);
        Assert.Equal("No occupation field.", skipped[noField]);
        Assert.Equal("Already Denied.", skipped[denied]);
        Assert.Equal("Not found.", skipped[unknown]);

        // Approved in bulk = live, like one at a time (the cache is refreshed).
        var matches = await MatchIdsAsync(user);
        Assert.Contains(a, matches);
        Assert.Contains(b, matches);
        Assert.DoesNotContain(denied, matches);
    }

    [TestDbFact]
    public async Task Denies_pending_listings_but_never_reopens_an_approved_one()
    {
        var pending = await CreateListingAsync(occupationField: null); // deny needs no field
        var approved = await CreateListingAsync();
        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(approved, "Approved")).StatusCode);

        var body = await ReadJsonAsync(await BulkAsync([pending, approved], "Denied"));

        Assert.Equal(pending, Guid.Parse(body["updated"]![0]!["id"]!.GetValue<string>()));
        Assert.Equal("Already Approved.", body["skipped"]![0]!["reason"]!.GetValue<string>());
    }

    [TestDbFact]
    public async Task Refuses_bad_requests_and_callers_without_the_admin_key()
    {
        var listing = await CreateListingAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await BulkAsync([listing], "Approved", key: null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await BulkAsync([listing], "Approved", key: "wrong")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await BulkAsync([listing], "Pending")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await BulkAsync([], "Approved")).StatusCode);
        var tooMany = Enumerable.Range(0, 501).Select(_ => Guid.NewGuid());
        Assert.Equal(HttpStatusCode.BadRequest, (await BulkAsync(tooMany, "Approved")).StatusCode);
    }
}
