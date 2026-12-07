using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record AdminReasonCount(string Reason, int Count);

public record AdminMatchTotals(
    int UsersWithActivity,
    int Shown,
    int OpenedSource,
    int Saved,
    int Hidden,
    int Applied,
    int Interview,
    int Offer,
    int Waiting,
    int Rejected,
    int NoResponse,
    int Withdrawn);

public record AdminOpportunityMatchStats(
    Guid OpportunityId,
    string Title,
    string Provider,
    OpportunityPath Path,
    bool IsArchived,
    int Shown,
    int OpenedSource,
    int Saved,
    int Hidden,
    List<AdminReasonCount> HideReasons,
    int Applied,
    int Interview,
    int Offer,
    int Rejected,
    int NoResponse);

// "Heard back" = any reply: an interview/offer (now or earlier) or a
// rejection. Withdrawn applications are left out of the response rate —
// the user stopped, not the provider.
public record AdminProviderMatchStats(
    string Provider,
    int Applied,
    int HeardBack,
    int NoResponse,
    int Waiting,
    int Withdrawn);

public record AdminFitOutcome(
    string FitLabel,
    int Applied,
    int Interview,
    int Offer,
    int Rejected,
    int NoResponse,
    int Waiting);

public record AdminMatchAnalyticsResponse(
    AdminMatchTotals Totals,
    List<AdminReasonCount> HideReasons,
    List<AdminReasonCount> RejectionReasons,
    List<AdminFitOutcome> FitOutcomes,
    List<AdminProviderMatchStats> Providers,
    List<AdminOpportunityMatchStats> Opportunities);

// Founder analytics over every user's match activity — step 6 of
// docs/engineering/studies/Match-Activity-Study.md §8 (§5's "What the founder gets"): why matches
// get hidden (overall and per opportunity), which providers answer
// applicants, and whether "Strong fit" applications actually reach
// interviews more often than "Possible fit" ones — the outcome data the
// weight-tuning questions in docs/engineering/studies/Matching-Algorithm-Study.md §6 never had.
//
// Read-only and aggregate. Two deliberate limits (study §7, minimisation):
// no per-user rows here (each user's own activity is already on their
// admin profile page), and the free-text "Other" notes are never read —
// only the fixed reason keys are counted. Everything is self-reported;
// nothing here is verified. Loads the activity tables whole, which is fine
// at prototype scale; it would need SQL-side grouping once there are
// thousands of users.
public static class MatchAnalyticsAdminEndpoints
{
    // Used when a hide/rejection was marked without picking a reason.
    private const string NoReason = "NoReason";
    // Applications from before the event history existed (step 1 migration),
    // or where the opportunity no longer matched at the moment of applying.
    private const string UnknownFit = "Unknown";

    public static void MapMatchAnalyticsAdminEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/admin/match-analytics", async (AppDbContext db) =>
        {
            var activity = await db.MatchActivities.AsNoTracking().ToListAsync();
            var interactions = await db.MatchInteractions.AsNoTracking()
                .Select(i => new { i.UserId, i.OpportunityId, i.OpenedSourceCount })
                .ToListAsync();
            var events = await db.MatchEvents.AsNoTracking()
                .Select(e => new { e.UserId, e.OpportunityId, e.FromStatus, e.ToStatus, e.OccurredAt, e.FitLabel })
                .ToListAsync();

            var eventsByPair = events
                .GroupBy(e => (e.UserId, e.OpportunityId))
                .ToDictionary(g => g.Key, g => g.OrderBy(e => e.OccurredAt).ToList());

            bool Ever(MatchActivity a, params MatchStatus[] statuses) =>
                eventsByPair.TryGetValue((a.UserId, a.OpportunityId), out var list)
                && list.Any(e => e.ToStatus is { } s && statuses.Contains(s));
            bool Interviewed(MatchActivity a) =>
                MatchOutcomes.ReachedInterview(a, Ever(a, MatchStatus.Interview, MatchStatus.Offer));
            bool Offered(MatchActivity a) =>
                MatchOutcomes.ReachedOffer(a, Ever(a, MatchStatus.Offer));

            // The fit label shown when the user marked this application —
            // from the most recent move into "applied or later" (so an
            // undone-then-redone application uses the redo).
            string FitAtApplying(MatchActivity a)
            {
                if (!eventsByPair.TryGetValue((a.UserId, a.OpportunityId), out var list))
                {
                    return UnknownFit;
                }
                var applyEvent = list.LastOrDefault(e =>
                    e.ToStatus is { } to && MatchStatusReasons.IsAfterApplying(to)
                    && (e.FromStatus is not { } from || !MatchStatusReasons.IsAfterApplying(from)));
                return applyEvent?.FitLabel ?? UnknownFit;
            }

            var applied = activity.Where(a => MatchStatusReasons.IsAfterApplying(a.Status)).ToList();
            var hidden = activity.Where(a => a.Status == MatchStatus.NotInterested).ToList();
            var rejected = activity.Where(a => a.Status == MatchStatus.Rejected).ToList();

            static List<AdminReasonCount> Reasons(IEnumerable<MatchActivity> rows) => rows
                .GroupBy(a => a.Reason ?? NoReason)
                .Select(g => new AdminReasonCount(g.Key, g.Count()))
                .OrderByDescending(r => r.Count).ThenBy(r => r.Reason)
                .ToList();

            // Shown = listed on /matches (step 2) or acted on, which implies it.
            var shownPairs = interactions.Select(i => (i.UserId, i.OpportunityId))
                .Union(activity.Select(a => (a.UserId, a.OpportunityId)))
                .ToHashSet();
            var openedPairs = interactions.Where(i => i.OpenedSourceCount > 0)
                .Select(i => (i.UserId, i.OpportunityId))
                .ToHashSet();

            var totals = new AdminMatchTotals(
                UsersWithActivity: activity.Select(a => a.UserId)
                    .Union(interactions.Where(i => i.OpenedSourceCount > 0).Select(i => i.UserId))
                    .Distinct().Count(),
                Shown: shownPairs.Count,
                OpenedSource: openedPairs.Count,
                Saved: activity.Count(a => a.Status == MatchStatus.Saved),
                Hidden: hidden.Count,
                Applied: applied.Count,
                Interview: applied.Count(Interviewed),
                Offer: applied.Count(Offered),
                Waiting: activity.Count(a => a.Status == MatchStatus.Applied),
                Rejected: rejected.Count,
                NoResponse: activity.Count(a => a.Status == MatchStatus.NoResponse),
                Withdrawn: activity.Count(a => a.Status == MatchStatus.Withdrawn));

            // Fit label vs. outcome, in the matcher's own order.
            string[] fitOrder = ["Strong fit", "Possible fit", "Limited fit", UnknownFit];
            var fitOutcomes = applied
                .GroupBy(FitAtApplying)
                .Select(g => new AdminFitOutcome(
                    FitLabel: g.Key,
                    Applied: g.Count(),
                    Interview: g.Count(Interviewed),
                    Offer: g.Count(Offered),
                    Rejected: g.Count(a => a.Status == MatchStatus.Rejected),
                    NoResponse: g.Count(a => a.Status == MatchStatus.NoResponse),
                    Waiting: g.Count(a => a.Status == MatchStatus.Applied)))
                .OrderBy(f => Array.IndexOf(fitOrder, f.FitLabel) is var i && i >= 0 ? i : fitOrder.Length)
                .ToList();

            // Per provider, from the snapshot taken when the user first
            // marked the match, so archived listings still count.
            var providers = applied
                .GroupBy(a => a.OpportunityProvider.Trim(), StringComparer.OrdinalIgnoreCase)
                .Select(g => new AdminProviderMatchStats(
                    Provider: g.First().OpportunityProvider.Trim(),
                    Applied: g.Count(),
                    HeardBack: g.Count(a => a.Status == MatchStatus.Rejected || Interviewed(a)),
                    NoResponse: g.Count(a => a.Status == MatchStatus.NoResponse),
                    Waiting: g.Count(a => a.Status == MatchStatus.Applied),
                    Withdrawn: g.Count(a => a.Status == MatchStatus.Withdrawn && !Interviewed(a))))
                .OrderByDescending(p => p.Applied).ThenBy(p => p.Provider)
                .ToList();

            // Per opportunity: only ones someone has acted on or clicked
            // through — "shown" alone would list every match of every user.
            var activityByOpportunity = activity.ToLookup(a => a.OpportunityId);
            var relevantIds = activity.Select(a => a.OpportunityId)
                .Union(openedPairs.Select(p => p.OpportunityId))
                .ToHashSet();
            var opportunities = await db.Opportunities.AsNoTracking()
                .Where(o => relevantIds.Contains(o.Id))
                .Select(o => new { o.Id, o.Title, o.Provider, o.Path, o.Status })
                .ToDictionaryAsync(o => o.Id);

            var opportunityStats = relevantIds
                .Where(opportunities.ContainsKey)
                .Select(id =>
                {
                    var o = opportunities[id];
                    var rows = activityByOpportunity[id].ToList();
                    var appliedRows = rows.Where(a => MatchStatusReasons.IsAfterApplying(a.Status)).ToList();
                    var hiddenRows = rows.Where(a => a.Status == MatchStatus.NotInterested).ToList();
                    return new AdminOpportunityMatchStats(
                        OpportunityId: id,
                        Title: o.Title,
                        Provider: o.Provider,
                        Path: o.Path,
                        IsArchived: o.Status == OpportunityStatus.Archived,
                        Shown: shownPairs.Count(p => p.OpportunityId == id),
                        OpenedSource: openedPairs.Count(p => p.OpportunityId == id),
                        Saved: rows.Count(a => a.Status == MatchStatus.Saved),
                        Hidden: hiddenRows.Count,
                        HideReasons: Reasons(hiddenRows),
                        Applied: appliedRows.Count,
                        Interview: appliedRows.Count(Interviewed),
                        Offer: appliedRows.Count(Offered),
                        Rejected: rows.Count(a => a.Status == MatchStatus.Rejected),
                        NoResponse: rows.Count(a => a.Status == MatchStatus.NoResponse));
                })
                .OrderByDescending(s => s.Hidden).ThenByDescending(s => s.Applied).ThenByDescending(s => s.OpenedSource)
                .ThenBy(s => s.Title)
                .ToList();

            return Results.Ok(new AdminMatchAnalyticsResponse(
                totals,
                Reasons(hidden),
                Reasons(rejected),
                fitOutcomes,
                providers,
                opportunityStats));
        }).AddEndpointFilter<AdminAuthFilter>();
    }
}
