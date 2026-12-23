using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record MatchPreviewRequest(string Email);

// The blur-then-unlock shape (docs/product/Monetization-Strategy.md §4.1) — a Free-tier
// user gets one real match per path (University + Ausbildung — see the
// Free-tier branch below for why this changed from a single overall top
// match on 2026-11-01) plus a bare count of the rest. Deliberately never
// sends any real data (title/provider/factors) for the blurred remainder —
// a signed-in user calling this endpoint directly (Postman, curl) must not
// be able to recover real match details this way, same discipline
// OpportunityCountsEndpoints.cs already follows for the anonymous count.
// Added 2026-11-01, alongside the Free-tier one-per-path change below — an
// aggregate count only (no listing detail), same "safe to send in full
// regardless of tier" rule StateCount already follows. Closes a real gap:
// a Free-tier user previously had no way to see how University vs
// Ausbildung opportunities split, only one combined blurredCount.
public record PathCount(string Path, int Count);

public record MatchesResponse(
    string EffectiveTier,
    DateTime? TierExpiresAt,
    // Phase 5 — see AccountResponse.LapsedTier's own comment; added here
    // too so /matches (where a Tier1/2 user actually spends their time)
    // can show the same "your access just lapsed" reminder, not just
    // /account.
    string? LapsedTier,
    DateTime? LapsedTierExpiresAt,
    List<MatchResult> Matches,
    int BlurredCount,
    List<StateCount> StateBreakdown,
    List<PathCount> PathBreakdown,
    // Which path tab /matches opens on when the URL doesn't name one —
    // see DefaultSection.
    string DefaultSection,
    // B3 free trial (2026-12-09). EffectiveTier above stays the PAID tier
    // (pages use it for upgrade options and prices); the trial is told
    // apart by TrialEndsAt. NewSinceTrialCount: locked matches the user
    // has never been shown — only set once their trial has ended.
    DateTime? TrialEndsAt = null,
    int? NewSinceTrialCount = null,
    // G3 recognition (2026-12-09): the user's own occupation field, verified
    // first, so /matches can show the recognition note for a regulated field.
    string? OccupationField = null,
    // G11 career outlook: approved listings in that field (all paths).
    int? FieldListingCount = null,
    // List | Map switch (2026-12-23): the same per-state counts split by
    // path, so the map follows the path tab. Aggregate counts only.
    List<PathStateCount>? StateBreakdownByPath = null);

// A per-state count of the user's FULL match list (before any blur
// truncation) — safe to send in full even to a Free-tier user, since it's
// an aggregate count with no per-listing detail, same "counts only" rule
// OpportunityCountsEndpoints.cs already follows. Agreed 2026-09-29: a
// ranked "state: count" list rather than a literal SVG map, after research
// found no strong precedent for a shaded-map-as-unlock-teaser even among
// same-market competitors.
public record StateCount(string State, int Count);

// StateCount for one path (University / Ausbildung) — same "counts only" rule.
public record PathStateCount(string Path, string State, int Count);

public static class MatchingEndpoints
{
    public static void MapMatchingEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/admin").AddEndpointFilter<AdminAuthFilter>();

        // Internal preview/test harness for the matcher — not the real
        // user-facing "opportunity count" feature yet (see CLAUDE.md Phase 2).
        // Looks up an already-captured Users row (see profile-snapshot.ts)
        // rather than taking a profile inline, so this exercises the real
        // data pipeline end to end.
        group.MapPost("/match-preview", async (MatchPreviewRequest request, AppDbContext db) =>
        {
            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);

            if (user is null)
            {
                return Results.NotFound(new { message = "No captured profile found for that email." });
            }

            var approvedOpportunities = await db.Opportunities
                .Where(o => o.Status == OpportunityStatus.Approved)
                .ToListAsync();

            var matches = MatchingService.Match(user, approvedOpportunities);

            return Results.Ok(matches);
        });

        // The real signup payoff (docs/product/Plan.md §4's "see real matches, still
        // free" boundary) — full match details (not just counts, unlike
        // /opportunity-counts) for the logged-in user's own profile only.
        // Session-authenticated, not admin-key-protected: this is for any
        // signed-up user, not just the founder.
        var authenticated = app.MapGroup("/").AddEndpointFilter<SessionAuthFilter>();

        authenticated.MapGet("/matches", async (HttpContext httpContext, AppDbContext db, ILoggerFactory loggerFactory, ApprovedOpportunityCache approvedCache) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var approvedOpportunities = await approvedCache.GetAsync(db);

            // Step 7 (docs/engineering/studies/Match-Activity-Study.md): the user's own "Not
            // interested" reasons move similar matches lower — re-order
            // only, with a visible note; see MatchPreferenceRanker.
            var activity = await db.MatchActivities.Where(a => a.UserId == user.Id).ToListAsync();
            var opportunitiesById = approvedOpportunities.ToDictionary(o => o.Id);
            var missingIds = activity.Select(a => a.OpportunityId).Where(id => !opportunitiesById.ContainsKey(id)).ToList();
            if (missingIds.Count > 0)
            {
                // Hidden listings archived since then still say what the user didn't want.
                foreach (var o in await db.Opportunities.Where(o => missingIds.Contains(o.Id)).ToListAsync())
                {
                    opportunitiesById[o.Id] = o;
                }
            }
            var matches = MatchPreferenceRanker.Apply(
                user, MatchingService.Match(user, approvedOpportunities), activity, opportunitiesById);

            var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
            var effectiveTier = EffectiveTierCalculator.Compute(purchases);
            // Phase 5 (docs/product/Monetization-Strategy.md §4.2e's in-app expiry
            // reminder) — /matches is where a Tier1/2 user actually spends
            // their time, unlike /account, so the expiry banner needs to be
            // computable here too, not just on /account (same data
            // AccountEndpoints.cs's GET /account already returns).
            var tierExpiresAt = EffectiveTierCalculator.ComputeExpiresAt(purchases, effectiveTier);
            var lapsedTier = EffectiveTierCalculator.ComputeLapsedTier(purchases, effectiveTier);

            // Computed from the FULL match list, before any blur truncation
            // — an aggregate count per state is safe to send in full even to
            // a Free-tier user (see StateCount's own comment).
            var stateBreakdown = StateBreakdown(matches);
            var stateBreakdownByPath = StateBreakdownByPath(matches);

            // Computed from the FULL match list, before any blur truncation
            // — safe to send in full (see PathCount's own comment).
            var pathBreakdown = matches
                .GroupBy(m => m.Path)
                .Select(g => new PathCount(g.Key.ToString(), g.Count()))
                .OrderByDescending(p => p.Count)
                .ToList();

            // B3: during the free trial a Free user sees everything, like Bronze.
            var canSeeAll = EffectiveTierCalculator.ComputeWithTrial(purchases, user.TrialEndsAt) != EffectiveTier.Free;
            var trialEnded = user.TrialEndsAt is { } trialEnd && trialEnd <= DateTime.UtcNow;

            if (!canSeeAll)
            {
                // One real visible match per path (University + Ausbildung),
                // not one overall — changed 2026-11-01. `matches` is already
                // sorted by score descending (after the user's own preference
                // re-order), so the first occurrence of
                // each path in iteration order is that path's own top
                // scorer; GroupBy preserves source order both across groups
                // and within each group. Previously a single global
                // `Take(1)` meant a path with no real opportunities tagged
                // to the user's occupation field could sit frozen behind
                // whichever other path's top pick happened to score higher
                // overall — changing occupation field could look like it
                // had no effect at all (founder-reported live 2026-11-01).
                // Two visible slots instead of one also means an edit is
                // now about twice as likely to visibly change something.
                var visible = FreeVisibleMatches(matches, activity);
                var blurredCount = matches.Count - visible.Count;

                // "N new matches since your trial ended": locked matches the
                // user was never shown (MatchInteractions.FirstShownAt).
                int? newSinceTrial = null;
                if (trialEnded && blurredCount > 0)
                {
                    var visibleIds = visible.Select(m => m.OpportunityId).ToHashSet();
                    var lockedIds = matches.Select(m => m.OpportunityId).Where(id => !visibleIds.Contains(id)).ToList();
                    var seen = await db.MatchInteractions
                        .Where(i => i.UserId == user.Id && lockedIds.Contains(i.OpportunityId))
                        .CountAsync();
                    newSinceTrial = lockedIds.Count - seen;
                }

                await RecordShownAsync(db, user.Id, visible, loggerFactory);
                return Results.Ok(new MatchesResponse(
                    effectiveTier.ToString(), tierExpiresAt, lapsedTier?.Tier.ToString(), lapsedTier?.ExpiresAt,
                    visible, blurredCount, stateBreakdown, pathBreakdown, DefaultSection(user.DesiredPath, pathBreakdown),
                    user.TrialEndsAt, newSinceTrial, user.VerifiedOccupationField ?? user.OccupationField,
                    OpportunityCountsEndpoints.FieldListingCount(user.VerifiedOccupationField ?? user.OccupationField, approvedOpportunities),
                    stateBreakdownByPath));
            }

            await RecordShownAsync(db, user.Id, matches, loggerFactory);
            return Results.Ok(new MatchesResponse(
                effectiveTier.ToString(), tierExpiresAt, lapsedTier?.Tier.ToString(), lapsedTier?.ExpiresAt,
                matches, 0, stateBreakdown, pathBreakdown, DefaultSection(user.DesiredPath, pathBreakdown),
                user.TrialEndsAt, OccupationField: user.VerifiedOccupationField ?? user.OccupationField,
                FieldListingCount: OpportunityCountsEndpoints.FieldListingCount(user.VerifiedOccupationField ?? user.OccupationField, approvedOpportunities),
                StateBreakdownByPath: stateBreakdownByPath));
        });
    }

    // What a Free user sees (B3, 2026-12-09): the top match per path (as
    // before), plus every match they worked on — saved, applied or any
    // later outcome — so ending the trial never takes back what they
    // started. "Not interested" doesn't count: it's hidden anyway. Keeps
    // the ranked order of `matches`.
    public static List<MatchResult> FreeVisibleMatches(List<MatchResult> matches, IEnumerable<MatchActivity> activity)
    {
        var workedOn = activity
            .Where(a => a.Status != MatchStatus.NotInterested)
            .Select(a => a.OpportunityId)
            .ToHashSet();
        var topPerPath = matches
            .GroupBy(m => m.Path)
            .Select(g => g.First().OpportunityId)
            .ToHashSet();
        return matches.Where(m => topPerPath.Contains(m.OpportunityId) || workedOn.Contains(m.OpportunityId)).ToList();
    }

    // Opens the tab for the path the user said they want (University or
    // Ausbildung) — until 2026-12-04 /matches always opened on Ausbildung
    // and the desired path wasn't used anywhere in matching
    // (docs/engineering/studies/Match-Activity-Study.md step 7's "Not my path" finding). Never lands
    // on an empty tab: if the desired path has no matches, or the user picked
    // Employment/Unsure, it opens Ausbildung, or University when only that
    // has matches. Uses the full counts, so it's the same for Free users.
    public static List<StateCount> StateBreakdown(IEnumerable<MatchResult> matches) => matches
        .Select(m => GermanStateMapper.ResolveState(m.Location))
        .Where(state => state is not null)
        .GroupBy(state => state!)
        .Select(g => new StateCount(g.Key, g.Count()))
        .OrderByDescending(s => s.Count)
        .ToList();

    public static List<PathStateCount> StateBreakdownByPath(IEnumerable<MatchResult> matches) => matches
        .GroupBy(m => m.Path)
        .SelectMany(g => StateBreakdown(g).Select(s => new PathStateCount(g.Key.ToString(), s.State, s.Count)))
        .ToList();

    internal static string DefaultSection(DesiredPath? desired, List<PathCount> paths)
    {
        int Count(string path) => paths.FirstOrDefault(p => p.Path == path)?.Count ?? 0;
        var preferred = desired switch
        {
            DesiredPath.University => "University",
            DesiredPath.Ausbildung => "Ausbildung",
            _ => null,
        };
        if (preferred is not null && Count(preferred) > 0)
        {
            return preferred;
        }
        return Count("Ausbildung") == 0 && Count("University") > 0 ? "University" : "Ausbildung";
    }

    // Records "first shown" for the matches actually returned (never the
    // blurred ones) — docs/engineering/studies/Match-Activity-Study.md step 2. Best-effort: a failure
    // here is logged and must never break the user's /matches page.
    private static async Task RecordShownAsync(
        AppDbContext db, Guid userId, List<MatchResult> returned, ILoggerFactory loggerFactory)
    {
        try
        {
            await MatchInteractionRecorder.RecordShownAsync(db, userId, returned.Select(m => m.OpportunityId).ToList());
        }
        catch (Exception ex)
        {
            loggerFactory.CreateLogger("Matches").LogWarning(ex, "Could not record shown matches for user {UserId}", userId);
        }
    }
}
