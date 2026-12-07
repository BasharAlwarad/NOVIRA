using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;

namespace Novira.Backend.Services;

public record MatchHistoryRetentionResult(DateTime Cutoff, int Minimised, bool DryRun);

// Retention for the match history (docs/engineering/studies/Match-Activity-Study.md §7/§9 question
// 6, decided 2026-12-04). MatchEvent rows are kept in full for
// MatchHistory:RetentionMonths (default 24 — two application cycles), then
// minimised rather than deleted:
// - cleared: ProfileSnapshotJson (the user's profile values at that moment),
//   FitFactorsJson, and the free-text "Other" ReasonNote — the parts that
//   say most about the person and matter only for near-term analysis;
// - kept: from/to status, the fixed reason key, the fit label and the date —
//   what the user's own funnel ("reached an interview") and the founder's
//   fit-label-vs-outcome analytics need. Deleting whole rows would silently
//   shrink a user's interview count and the analytics instead.
// Everything is still deleted with the account (cascade, unchanged).
// MatchActivity (the current status) and MatchInteraction (first shown /
// official page opened) are the user's live tracker and stay while the
// account exists — a rule for long-inactive accounts is a separate,
// account-wide decision, not made here.
//
// Runs from the hourly background job; one bulk UPDATE that touches only
// rows not yet minimised, so a run with nothing due costs one query.
public class MatchHistoryRetentionService(AppDbContext db, IConfiguration configuration, ILogger<MatchHistoryRetentionService> logger)
{
    public const int DefaultRetentionMonths = 24;
    public const string MinimisedSnapshot = "{}";

    public async Task<MatchHistoryRetentionResult> RunAsync(DateTime now, bool dryRun = false)
    {
        var months = configuration.GetValue("MatchHistory:RetentionMonths", DefaultRetentionMonths);
        var cutoff = now.AddMonths(-months);

        var due = db.MatchEvents.Where(e => e.OccurredAt < cutoff
            && (e.ProfileSnapshotJson != MinimisedSnapshot || e.FitFactorsJson != null || e.ReasonNote != null));

        if (dryRun)
        {
            return new(cutoff, await due.CountAsync(), true);
        }

        var minimised = await due.ExecuteUpdateAsync(set => set
            .SetProperty(e => e.ProfileSnapshotJson, MinimisedSnapshot)
            .SetProperty(e => e.FitFactorsJson, (string?)null)
            .SetProperty(e => e.ReasonNote, (string?)null));

        if (minimised > 0)
        {
            logger.LogInformation("Minimised {Count} match history event(s) older than {Cutoff:O}", minimised, cutoff);
        }
        return new(cutoff, minimised, false);
    }
}
