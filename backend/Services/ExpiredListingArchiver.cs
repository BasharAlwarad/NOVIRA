using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

// Archives training places whose start date has passed (founder's decision,
// 2026-12-22). Matching only hid passed application deadlines, so expired
// Ausbildung places kept showing with a "start has passed" note, and 22 of
// them sat in the review queue. Runs on the hourly background tick.
// - Only one-off training places: Ausbildung, and anything from the
//   Bundesagentur (dual-study ads too). Hand-entered or researched university
//   programmes are kept: they run every year, so their date is a semester
//   start, not a deadline for this place.
// - Pending and Approved rows; Denied and Archived ones are left alone.
// - A listing without a start date is kept (unknown stays unknown).
// - Reversible: approving an archived listing in the admin page reopens it.
public static class ExpiredListingArchiver
{
    public const string Reason = "Start date has passed";

    public static async Task<int> ArchiveAsync(AppDbContext db, ApprovedOpportunityCache approvedCache, DateTime now)
    {
        var today = DateOnly.FromDateTime(now);
        // One statement, one round trip.
        var archived = await db.Opportunities
            .Where(o => (o.Status == OpportunityStatus.Pending || o.Status == OpportunityStatus.Approved)
                && o.StartDate != null && o.StartDate < today
                && (o.Path == OpportunityPath.Ausbildung || o.Source == OpportunitySource.Bundesagentur))
            .ExecuteUpdateAsync(s => s
                .SetProperty(o => o.Status, OpportunityStatus.Archived)
                .SetProperty(o => o.ArchivedAt, now)
                .SetProperty(o => o.ArchiveReason, Reason));

        if (archived > 0)
        {
            approvedCache.Invalidate();
        }
        return archived;
    }
}
