using Microsoft.Extensions.DependencyInjection;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests.Integration;

// Training places whose start date has passed are archived (founder,
// 2026-12-22). The run uses "now" = 2000-06-01 and test listings dated around
// it, so no other row in the test database is touched.
[Collection(ApiCollection.Name)]
public class ExpiredListingArchiverTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private static readonly DateTime Now = new(2000, 6, 1, 12, 0, 0, DateTimeKind.Utc);
    private static readonly DateOnly Passed = new(2000, 5, 31);
    private static readonly DateOnly Today = new(2000, 6, 1);

    private async Task<Guid> ListingAsync(DateOnly? start, string status = "Pending",
        OpportunityPath path = OpportunityPath.Ausbildung, OpportunitySource? source = null)
    {
        var id = await CreateListingAsync();
        if (status != "Pending")
        {
            await SetListingStatusAsync(id, status);
        }
        await WithDbAsync(async db =>
        {
            var o = await db.Opportunities.FindAsync(id);
            o!.StartDate = start;
            o.Path = path;
            if (source is { } s) o.Source = s;
            await db.SaveChangesAsync();
        });
        return id;
    }

    private Task<Opportunity> GetAsync(Guid id) =>
        WithDbAsync(async db => (await db.Opportunities.FindAsync(id))!);

    [TestDbFact]
    public async Task Archives_pending_and_approved_training_places_whose_start_has_passed()
    {
        var user = await SignUpAsync(DefaultProfile("welding")); // in the trial: sees every match
        var pendingPassed = await ListingAsync(Passed);
        var approvedPassed = await ListingAsync(Passed, "Approved");
        var dualStudyPassed = await ListingAsync(Passed, "Approved", OpportunityPath.University, OpportunitySource.Bundesagentur);
        var startsToday = await ListingAsync(Today, "Approved");
        var noStart = await ListingAsync(null, "Approved");
        var deniedPassed = await ListingAsync(Passed, "Denied");
        var universityProgramme = await ListingAsync(Passed, "Approved", OpportunityPath.University, OpportunitySource.Manual);
        Assert.Contains(approvedPassed, await MatchIdsAsync(user));

        var archived = await WithDbAsync(db => ExpiredListingArchiver.ArchiveAsync(
            db, Factory.Services.GetRequiredService<ApprovedOpportunityCache>(), Now));

        Assert.Equal(3, archived);
        foreach (var id in new[] { pendingPassed, approvedPassed, dualStudyPassed })
        {
            var o = await GetAsync(id);
            Assert.Equal(OpportunityStatus.Archived, o.Status);
            Assert.Equal(ExpiredListingArchiver.Reason, o.ArchiveReason);
            Assert.NotNull(o.ArchivedAt);
        }
        Assert.Equal(OpportunityStatus.Approved, (await GetAsync(startsToday)).Status);
        Assert.Equal(OpportunityStatus.Approved, (await GetAsync(noStart)).Status);
        Assert.Equal(OpportunityStatus.Denied, (await GetAsync(deniedPassed)).Status);
        Assert.Equal(OpportunityStatus.Approved, (await GetAsync(universityProgramme)).Status);

        // Gone from matches at once (the cache is refreshed).
        var matches = await MatchIdsAsync(user);
        Assert.DoesNotContain(approvedPassed, matches);
        Assert.Contains(startsToday, matches);

        // A second run changes nothing.
        Assert.Equal(0, await WithDbAsync(db => ExpiredListingArchiver.ArchiveAsync(
            db, Factory.Services.GetRequiredService<ApprovedOpportunityCache>(), Now)));
    }
}
