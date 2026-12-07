using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

// The live (Approved) opportunities, kept in memory for a short while
// (docs/product/App-Review.md C4, 2026-12-06). /matches, /match-insights and the public
// /opportunity-counts each loaded the whole list on every request — one of
// the ~6 database round trips that made /matches take ~1.1 s from a
// machine far from the database. The list only changes when an admin
// approves, denies or archives a listing, and both of those endpoints call
// Invalidate(); the short lifetime bounds staleness on a second backend
// instance, which this in-memory copy can't see invalidations from.
//
// Read-only: the entities are loaded untracked and shared between
// requests — never modify them. Background jobs (reminders, payment
// welcome counts, sync) still query the database directly.
public class ApprovedOpportunityCache
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(2);

    private readonly SemaphoreSlim _lock = new(1, 1);
    private IReadOnlyList<Opportunity>? _cached;
    private DateTime _loadedAt;
    private long _version;

    public async Task<IReadOnlyList<Opportunity>> GetAsync(AppDbContext db)
    {
        var cached = _cached;
        if (cached is not null && DateTime.UtcNow - _loadedAt < Lifetime)
        {
            return cached;
        }

        await _lock.WaitAsync();
        try
        {
            if (_cached is not null && DateTime.UtcNow - _loadedAt < Lifetime)
            {
                return _cached;
            }

            var versionAtStart = Interlocked.Read(ref _version);
            var loaded = await db.Opportunities
                .AsNoTracking()
                .Where(o => o.Status == OpportunityStatus.Approved)
                .ToListAsync();

            // An invalidation during the load means this copy may be stale:
            // use it for this request, but don't keep it.
            if (Interlocked.Read(ref _version) == versionAtStart)
            {
                _cached = loaded;
                _loadedAt = DateTime.UtcNow;
            }
            return loaded;
        }
        finally
        {
            _lock.Release();
        }
    }

    public void Invalidate()
    {
        Interlocked.Increment(ref _version);
        _cached = null;
    }
}
