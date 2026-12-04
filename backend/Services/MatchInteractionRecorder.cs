using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;

namespace Novira.Backend.Services;

// Writes MatchInteraction rows (Models/MatchInteraction.cs). Both writes are
// single INSERT ... ON CONFLICT statements, so two open tabs loading
// /matches (or a double-click on "View official page") can't race into a
// duplicate-key error or lose a count.
public static class MatchInteractionRecorder
{
    // Records "first shown" for any of these matches the user hasn't been
    // shown before. Reads first so the common case (nothing new) writes
    // nothing at all.
    public static async Task RecordShownAsync(AppDbContext db, Guid userId, IReadOnlyCollection<Guid> opportunityIds)
    {
        if (opportunityIds.Count == 0)
        {
            return;
        }

        var ids = opportunityIds.ToArray();
        var known = await db.MatchInteractions
            .Where(i => i.UserId == userId && ids.Contains(i.OpportunityId))
            .Select(i => i.OpportunityId)
            .ToListAsync();

        var missing = ids.Except(known).ToArray();
        if (missing.Length == 0)
        {
            return;
        }

        var now = DateTime.UtcNow;
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "MatchInteractions" ("Id", "UserId", "OpportunityId", "FirstShownAt", "OpenedSourceCount")
            SELECT gen_random_uuid(), {userId}, o, {now}, 0 FROM unnest({missing}) AS o
            ON CONFLICT ("UserId", "OpportunityId") DO NOTHING
            """);
    }

    public static async Task RecordOpenedSourceAsync(AppDbContext db, Guid userId, Guid opportunityId)
    {
        var now = DateTime.UtcNow;
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "MatchInteractions"
                ("Id", "UserId", "OpportunityId", "FirstShownAt", "FirstOpenedSourceAt", "LastOpenedSourceAt", "OpenedSourceCount")
            VALUES (gen_random_uuid(), {userId}, {opportunityId}, {now}, {now}, {now}, 1)
            ON CONFLICT ("UserId", "OpportunityId") DO UPDATE SET
                "FirstOpenedSourceAt" = COALESCE("MatchInteractions"."FirstOpenedSourceAt", EXCLUDED."FirstOpenedSourceAt"),
                "LastOpenedSourceAt" = EXCLUDED."LastOpenedSourceAt",
                "OpenedSourceCount" = "MatchInteractions"."OpenedSourceCount" + 1
            """);
    }
}
