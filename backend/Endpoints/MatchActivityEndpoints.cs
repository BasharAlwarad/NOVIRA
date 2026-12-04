using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record MatchActivityResponse(
    Guid OpportunityId,
    MatchStatus Status,
    string? Reason,
    string? ReasonNote,
    DateTime? AppliedAt,
    DateTime StatusChangedAt,
    // Snapshotted display data — see MatchActivity.cs's own comment for why
    // this doesn't depend on /matches still returning the opportunity.
    string OpportunityTitle,
    string OpportunityProvider,
    OpportunityPath OpportunityPath,
    // The one field that's NOT from the snapshot — archiving can happen
    // *after* a user acted, so this needs a live check against the
    // opportunity's current status, not a frozen-at-mark-time value.
    bool IsArchived);

// The user's own funnel (Match-Activity-Study.md §5, step 4). Funnel
// stages are cumulative — "reached at least": a match rejected after an
// interview still counts under Interview, which the current status alone
// can't tell, so it's read from the MatchEvent history. Saved/Hidden and
// the closed outcomes are side counts of current status, not stages.
public record MatchFunnelResponse(
    int Shown,
    int Applied,
    int Interview,
    int Offer,
    int Waiting,
    int Saved,
    int Hidden,
    int Rejected,
    int NoResponse,
    int Withdrawn);

public record SetMatchStatusRequest(MatchStatus Status, string? Reason, string? ReasonNote);

// The match tracker (Match-Activity-Study.md §3/§4, step 1 of its build
// order). A user sets one self-reported status per match — Saved, Not
// interested (+ optional reason), Applied, Interview, or a closed outcome
// (+ optional rejection reason) — and every change is also appended to
// MatchEvent with a snapshot of why the match was shown. Session-
// authenticated like /matches itself, not tier-gated — self-tracking isn't
// a paid feature, same reasoning as the un-gated intake form.
public static class MatchActivityEndpoints
{
    private const int MaxReasonNoteLength = 200;

    public static void MapMatchActivityEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/").AddEndpointFilter<SessionAuthFilter>();

        group.MapGet("/match-activity", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var activity = await db.MatchActivities
                .Where(a => a.UserId == user.Id)
                .ToListAsync();

            var opportunityIds = activity.Select(a => a.OpportunityId).ToList();
            var archivedIds = (await db.Opportunities
                .Where(o => opportunityIds.Contains(o.Id) && o.Status == OpportunityStatus.Archived)
                .Select(o => o.Id)
                .ToListAsync())
                .ToHashSet();

            return Results.Ok(activity.Select(a => ToResponse(a, archivedIds.Contains(a.OpportunityId))));
        });

        group.MapGet("/match-funnel", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var activity = await db.MatchActivities.Where(a => a.UserId == user.Id).ToListAsync();
            var shownIds = await db.MatchInteractions
                .Where(i => i.UserId == user.Id)
                .Select(i => i.OpportunityId)
                .ToListAsync();
            var reached = (await db.MatchEvents
                .Where(e => e.UserId == user.Id && (e.ToStatus == MatchStatus.Interview || e.ToStatus == MatchStatus.Offer))
                .Select(e => new { e.OpportunityId, e.ToStatus })
                .ToListAsync());
            var everInterview = reached.Select(e => e.OpportunityId).ToHashSet();
            var everOffer = reached.Where(e => e.ToStatus == MatchStatus.Offer).Select(e => e.OpportunityId).ToHashSet();

            // Only matches still marked as applied-or-later count; a mark
            // that was undone or moved back to Saved no longer does.
            var applied = activity.Where(a => MatchStatusReasons.IsAfterApplying(a.Status)).ToList();
            // History only counts for matches that have since closed (e.g.
            // rejected after an interview, or an offer later declined). A
            // match moved back to an earlier stage is a correction — "I
            // tapped Interview by mistake" — and counts where it is now.
            static bool Closed(MatchStatus s) => s is MatchStatus.Rejected or MatchStatus.NoResponse or MatchStatus.Withdrawn;
            var interview = applied.Count(a => a.Status is MatchStatus.Interview or MatchStatus.Offer
                || (Closed(a.Status) && everInterview.Contains(a.OpportunityId)));
            var offer = applied.Count(a => a.Status == MatchStatus.Offer
                || (Closed(a.Status) && everOffer.Contains(a.OpportunityId)));

            // "Shown" started being recorded with step 2; anything the user
            // acted on before that was obviously shown too.
            var shown = shownIds.Union(activity.Select(a => a.OpportunityId)).Count();

            return Results.Ok(new MatchFunnelResponse(
                Shown: shown,
                Applied: applied.Count,
                Interview: interview,
                Offer: offer,
                Waiting: activity.Count(a => a.Status == MatchStatus.Applied),
                Saved: activity.Count(a => a.Status == MatchStatus.Saved),
                Hidden: activity.Count(a => a.Status == MatchStatus.NotInterested),
                Rejected: activity.Count(a => a.Status == MatchStatus.Rejected),
                NoResponse: activity.Count(a => a.Status == MatchStatus.NoResponse),
                Withdrawn: activity.Count(a => a.Status == MatchStatus.Withdrawn)));
        });

        // Rule-based suggestions from the user's own history (step 5) — see
        // MatchInsightsService for the rules and the legal-scope limits.
        group.MapGet("/match-insights", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var activity = await db.MatchActivities.Where(a => a.UserId == user.Id).ToListAsync();
            var approved = await db.Opportunities.Where(o => o.Status == OpportunityStatus.Approved).ToListAsync();
            var currentMatches = MatchingService.Match(user, approved);
            var hasCvRequest = await db.CvRequests.AnyAsync(r => r.UserId == user.Id);
            var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
            var tier = EffectiveTierCalculator.Compute(purchases);
            var canRequestCv = tier is EffectiveTier.Tier2 or EffectiveTier.Tier3;

            return Results.Ok(MatchInsightsService.Build(
                user, activity, currentMatches, approved.ToDictionary(o => o.Id), hasCvRequest, canRequestCv));
        });

        // Set (create or change) the status. Setting the same status and
        // reason again is a no-op, not a new event — a double-click or a
        // retried request shouldn't pollute the history.
        group.MapPut("/matches/{opportunityId:guid}/status", async (
            Guid opportunityId, SetMatchStatusRequest request, HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var (reason, reasonNote, error) = ValidateReason(request);
            if (error is not null)
            {
                return Results.BadRequest(new { message = error });
            }

            var opportunity = await db.Opportunities.FindAsync(opportunityId);
            if (opportunity is null)
            {
                return Results.NotFound();
            }

            var existing = await db.MatchActivities
                .FirstOrDefaultAsync(a => a.UserId == user.Id && a.OpportunityId == opportunityId);
            var isArchived = opportunity.Status == OpportunityStatus.Archived;

            if (existing is not null && existing.Status == request.Status
                && existing.Reason == reason && existing.ReasonNote == reasonNote)
            {
                return Results.Ok(ToResponse(existing, isArchived));
            }

            var now = DateTime.UtcNow;
            var previousStatus = existing?.Status;
            var activity = existing ?? new MatchActivity
            {
                UserId = user.Id,
                OpportunityId = opportunityId,
                OpportunityTitle = opportunity.Title,
                OpportunityProvider = opportunity.Provider,
                OpportunityPath = opportunity.Path,
                CreatedAt = now,
            };

            activity.Status = request.Status;
            activity.Reason = reason;
            activity.ReasonNote = reasonNote;
            activity.StatusChangedAt = now;
            // Anything from Applied onwards implies they applied; keep the
            // first date if they already had one. Going back to Saved/Not
            // interested (e.g. "Applied" was a mis-tap) clears it.
            activity.AppliedAt = MatchStatusReasons.IsAfterApplying(request.Status)
                ? activity.AppliedAt ?? now
                : null;

            if (existing is null)
            {
                db.MatchActivities.Add(activity);
            }

            db.MatchEvents.Add(BuildEvent(user, opportunity, previousStatus, request.Status, reason, reasonNote, now));

            try
            {
                await db.SaveChangesAsync();
            }
            catch (DbUpdateException) when (existing is null)
            {
                // Two first-time requests raced on the unique (UserId,
                // OpportunityId) index — the other one won; return its state.
                db.ChangeTracker.Clear();
                var winner = await db.MatchActivities
                    .FirstAsync(a => a.UserId == user.Id && a.OpportunityId == opportunityId);
                return Results.Ok(ToResponse(winner, isArchived));
            }

            return Results.Ok(ToResponse(activity, isArchived));
        });

        // The user clicked "View official page" (Match-Activity-Study.md step
        // 2). Fire-and-forget from the browser; 204 either way it lands.
        group.MapPost("/matches/{opportunityId:guid}/opened-source", async (
            Guid opportunityId, HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            if (!await db.Opportunities.AnyAsync(o => o.Id == opportunityId))
            {
                return Results.NotFound();
            }

            await MatchInteractionRecorder.RecordOpenedSourceAsync(db, user.Id, opportunityId);
            return Results.NoContent();
        });

        // Clear the status ("undo"). The current-state row goes, so the match
        // is "not decided yet" again, but the clear is still recorded in the
        // history. A no-op 200 if there was nothing to clear.
        group.MapDelete("/matches/{opportunityId:guid}/status", async (
            Guid opportunityId, HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var existing = await db.MatchActivities
                .FirstOrDefaultAsync(a => a.UserId == user.Id && a.OpportunityId == opportunityId);
            if (existing is null)
            {
                return Results.Ok(new { cleared = false });
            }

            var opportunity = await db.Opportunities.FindAsync(opportunityId);
            db.MatchActivities.Remove(existing);
            if (opportunity is not null)
            {
                db.MatchEvents.Add(BuildEvent(user, opportunity, existing.Status, null, null, null, DateTime.UtcNow));
            }
            await db.SaveChangesAsync();

            return Results.Ok(new { cleared = true });
        });
    }

    // A reason is only accepted for NotInterested/Rejected and must be one of
    // the fixed keys; a note only with "Other". Anything else is dropped or
    // rejected rather than stored, keeping the data analysable and minimal.
    private static (string? Reason, string? ReasonNote, string? Error) ValidateReason(SetMatchStatusRequest request)
    {
        if (!Enum.IsDefined(request.Status))
        {
            return (null, null, "Unknown status.");
        }

        var allowed = MatchStatusReasons.For(request.Status);
        var reason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();

        if (reason is null)
        {
            return (null, null, null);
        }
        if (allowed is null)
        {
            return (null, null, "This status doesn't take a reason.");
        }
        if (!allowed.Contains(reason))
        {
            return (null, null, "Unknown reason.");
        }

        if (reason != MatchStatusReasons.Other)
        {
            return (reason, null, null);
        }

        var note = string.IsNullOrWhiteSpace(request.ReasonNote) ? null : request.ReasonNote.Trim();
        if (note is not null && note.Length > MaxReasonNoteLength)
        {
            return (null, null, $"Please keep the note under {MaxReasonNoteLength} characters.");
        }
        return (reason, note, null);
    }

    private static readonly JsonSerializerOptions SnapshotJson = new()
    {
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() },
    };

    // Re-runs the (pure, DB-free) matcher for just this one opportunity so
    // the event records the fit as the user saw it at that moment, plus the
    // profile values matching uses. Archived or no-longer-matching
    // opportunities simply get no fit label.
    private static MatchEvent BuildEvent(
        User user, Opportunity opportunity, MatchStatus? from, MatchStatus? to,
        string? reason, string? reasonNote, DateTime now)
    {
        var match = opportunity.Status == OpportunityStatus.Approved
            ? MatchingService.Match(user, [opportunity]).FirstOrDefault()
            : null;

        var profile = new
        {
            user.OccupationField,
            user.VerifiedOccupationField,
            user.DesiredPath,
            user.HighestEducation,
            user.VerifiedHighestEducation,
            user.GermanLevel,
            user.VerifiedGermanLevel,
            user.EnglishLevel,
            user.VerifiedEnglishLevel,
            user.LanguageCertificate,
            user.VerifiedHasCertifiedLanguageProof,
            user.FinancialSituation,
            user.StartTimeline,
            user.RegionFlexibility,
        };

        return new MatchEvent
        {
            UserId = user.Id,
            OpportunityId = opportunity.Id,
            FromStatus = from,
            ToStatus = to,
            Reason = reason,
            ReasonNote = reasonNote,
            OccurredAt = now,
            FitLabel = match?.FitLabel,
            FitFactorsJson = match is null ? null : JsonSerializer.Serialize(match.Factors, SnapshotJson),
            ProfileSnapshotJson = JsonSerializer.Serialize(profile, SnapshotJson),
        };
    }

    private static MatchActivityResponse ToResponse(MatchActivity activity, bool isArchived) =>
        new(activity.OpportunityId, activity.Status, activity.Reason, activity.ReasonNote,
            activity.AppliedAt, activity.StatusChangedAt,
            activity.OpportunityTitle, activity.OpportunityProvider, activity.OpportunityPath, isArchived);
}
