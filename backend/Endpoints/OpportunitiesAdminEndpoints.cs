using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record OpportunityResponse(
    Guid Id,
    string Title,
    string Provider,
    OpportunityPath Path,
    string? Location,
    string? Description,
    string? SourceUrl,
    OpportunitySource Source,
    string? SourceRef,
    string? OccupationField,
    LanguageLevel? RequiredGermanLevel,
    LanguageLevel? RequiredEnglishLevel,
    bool RequiresCertifiedLanguageProof,
    EducationLevel? MinEducationLevel,
    int? MonthlyCompensationEur,
    int? TuitionFeeEur,
    DateOnly? StartDate,
    DateOnly? ApplicationDeadline,
    OpportunityStatus Status,
    DateTime CreatedAt,
    DateTime? ReviewedAt,
    DateTime? ArchivedAt,
    string? ArchiveReason,
    int StaleCheckMissCount,
    bool IsDualStudy);

public record UpdateOpportunityStatusRequest(OpportunityStatus Status);
public record SetOccupationFieldRequest(string? OccupationField);
public record ArchiveOpportunityRequest(string? Reason);
public record BulkOpportunityStatusRequest(List<Guid>? Ids, OpportunityStatus Status);
public record BulkSkipped(Guid Id, string Reason);
public record BulkOpportunityStatusResponse(List<OpportunityResponse> Updated, List<BulkSkipped> Skipped);

// The manual-curation counterpart to OpportunitySyncService — for sources
// with no API to sync from (currently: all University data). Deliberately
// generic over OpportunityPath, not University-only, so the same mechanism
// covers hand-curated Ausbildung entries too if that's ever needed. Source
// is always Manual and Status always Pending server-side, never
// client-supplied — this must go through the same review gate as
// everything else, never land pre-approved.
public record CreateOpportunityRequest(
    string Title,
    string Provider,
    OpportunityPath Path,
    string? Location,
    string? Description,
    string? SourceUrl,
    string? OccupationField,
    LanguageLevel? RequiredGermanLevel,
    LanguageLevel? RequiredEnglishLevel,
    bool RequiresCertifiedLanguageProof,
    EducationLevel? MinEducationLevel,
    int? MonthlyCompensationEur,
    int? TuitionFeeEur,
    DateOnly? StartDate,
    DateOnly? ApplicationDeadline);

public static class OpportunitiesAdminEndpoints
{
    public const int MaxBulkIds = 500;

    private static OpportunityResponse ToResponse(Opportunity o) => new(
        o.Id, o.Title, o.Provider, o.Path, o.Location, o.Description, o.SourceUrl,
        o.Source, o.SourceRef, o.OccupationField, o.RequiredGermanLevel, o.RequiredEnglishLevel,
        o.RequiresCertifiedLanguageProof, o.MinEducationLevel, o.MonthlyCompensationEur,
        o.TuitionFeeEur, o.StartDate, o.ApplicationDeadline, o.Status, o.CreatedAt, o.ReviewedAt,
        o.ArchivedAt, o.ArchiveReason, o.StaleCheckMissCount, o.IsDualStudy);

    public static void MapOpportunitiesAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/admin/opportunities").AddEndpointFilter<AdminAuthFilter>();

        group.MapGet("/", async (AppDbContext db) =>
        {
            var opportunities = await db.Opportunities
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return Results.Ok(opportunities.Select(ToResponse));
        });

        group.MapPost("/", async (CreateOpportunityRequest request, AppDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Provider))
            {
                return Results.BadRequest(new { message = "Title and provider are required." });
            }

            var opportunity = new Opportunity
            {
                Title = request.Title.Trim(),
                Provider = request.Provider.Trim(),
                Path = request.Path,
                Location = request.Location,
                Description = request.Description,
                SourceUrl = request.SourceUrl,
                Source = OpportunitySource.Manual,
                OccupationField = request.OccupationField,
                RequiredGermanLevel = request.RequiredGermanLevel,
                RequiredEnglishLevel = request.RequiredEnglishLevel,
                RequiresCertifiedLanguageProof = request.RequiresCertifiedLanguageProof,
                MinEducationLevel = request.MinEducationLevel,
                MonthlyCompensationEur = request.MonthlyCompensationEur,
                TuitionFeeEur = request.TuitionFeeEur,
                StartDate = request.StartDate,
                ApplicationDeadline = request.ApplicationDeadline,
                Status = OpportunityStatus.Pending,
            };

            db.Opportunities.Add(opportunity);
            await db.SaveChangesAsync();

            return Results.Created($"/admin/opportunities/{opportunity.Id}", ToResponse(opportunity));
        });

        group.MapPatch("/{id:guid}", async (Guid id, UpdateOpportunityStatusRequest request, AppDbContext db, ApprovedOpportunityCache approvedCache) =>
        {
            if (request.Status is not (OpportunityStatus.Approved or OpportunityStatus.Denied))
            {
                return Results.BadRequest(new { message = "Status must be Approved or Denied." });
            }

            var opportunity = await db.Opportunities.FindAsync(id);
            if (opportunity is null)
            {
                return Results.NotFound();
            }

            // Reverting out of Archived (e.g. an admin correcting a mistaken
            // archive) needs its archive metadata cleared too — otherwise a
            // now-Approved opportunity would still show a stale "Archived
            // at .../reason ..." in the admin UI, even though it's live again.
            if (opportunity.Status == OpportunityStatus.Archived)
            {
                opportunity.ArchivedAt = null;
                opportunity.ArchiveReason = null;
                opportunity.StaleCheckMissCount = 0;
            }

            // An untagged listing matches nobody (MatchingService), so
            // approving one would publish it to no one — set the field first.
            if (request.Status == OpportunityStatus.Approved && string.IsNullOrWhiteSpace(opportunity.OccupationField))
            {
                return Results.BadRequest(new { message = "Set an occupation field before approving — without one, this listing can't match anyone." });
            }

            opportunity.Status = request.Status;
            opportunity.ReviewedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();
            approvedCache.Invalidate();

            return Results.Ok(ToResponse(opportunity));
        });

        // Bulk review (2026-12-21, MVP plan §1.4 G1): approve or deny many
        // Pending listings at once, with the same rules as one at a time.
        // Only Pending rows change (a bulk action never reopens a decided or
        // archived listing); approving skips a listing without an occupation
        // field and says so. One query and one save: each round trip to the
        // database costs ~170 ms.
        group.MapPost("/bulk-status", async (BulkOpportunityStatusRequest request, AppDbContext db, ApprovedOpportunityCache approvedCache) =>
        {
            if (request.Status is not (OpportunityStatus.Approved or OpportunityStatus.Denied))
            {
                return Results.BadRequest(new { message = "Status must be Approved or Denied." });
            }
            var ids = (request.Ids ?? []).Distinct().ToList();
            if (ids.Count == 0 || ids.Count > MaxBulkIds)
            {
                return Results.BadRequest(new { message = $"Pick between 1 and {MaxBulkIds} listings." });
            }

            var found = await db.Opportunities.Where(o => ids.Contains(o.Id)).ToListAsync();
            var skipped = ids.Where(id => found.All(o => o.Id != id))
                .Select(id => new BulkSkipped(id, "Not found."))
                .ToList();
            var updated = new List<Opportunity>();
            var now = DateTime.UtcNow;
            foreach (var opportunity in found)
            {
                if (opportunity.Status != OpportunityStatus.Pending)
                {
                    skipped.Add(new BulkSkipped(opportunity.Id, $"Already {opportunity.Status}."));
                }
                else if (request.Status == OpportunityStatus.Approved && string.IsNullOrWhiteSpace(opportunity.OccupationField))
                {
                    skipped.Add(new BulkSkipped(opportunity.Id, "No occupation field."));
                }
                else
                {
                    opportunity.Status = request.Status;
                    opportunity.ReviewedAt = now;
                    updated.Add(opportunity);
                }
            }

            if (updated.Count > 0)
            {
                await db.SaveChangesAsync();
                if (request.Status == OpportunityStatus.Approved)
                {
                    approvedCache.Invalidate();
                }
            }

            return Results.Ok(new BulkOpportunityStatusResponse(updated.Select(ToResponse).ToList(), skipped));
        });

        // Sets or changes a listing's occupation field (added 2026-12-06) —
        // the review step CLAUDE.md always assumed ("an unmapped entry just
        // needs a human to tag it during review") but that never existed.
        // Values are NOVIRA's kebab-case field keys (the 110-value list
        // lives in the frontend's types/assessment.ts and the admin picker
        // only offers those); this only checks the shape.
        group.MapPut("/{id:guid}/occupation-field", async (Guid id, SetOccupationFieldRequest request, AppDbContext db, ApprovedOpportunityCache approvedCache) =>
        {
            var field = request.OccupationField?.Trim();
            if (string.IsNullOrEmpty(field) || field.Length > 60 || !System.Text.RegularExpressions.Regex.IsMatch(field, "^[a-z]+(-[a-z]+)*$"))
            {
                return Results.BadRequest(new { message = "Pick an occupation field from the list." });
            }

            var opportunity = await db.Opportunities.FindAsync(id);
            if (opportunity is null)
            {
                return Results.NotFound();
            }

            opportunity.OccupationField = field;
            await db.SaveChangesAsync();
            approvedCache.Invalidate();

            return Results.Ok(ToResponse(opportunity));
        });

        // Retires a listing without deleting it — see OpportunityStatus.
        // Archived's own comment for why deletion was never the right move
        // (MatchActivity/CvRequest have Restrict-on-delete FKs specifically
        // so a user's history survives this). Only reachable from Approved —
        // archiving something Pending/Denied isn't a meaningful action,
        // since neither was ever live for matching in the first place.
        group.MapPost("/{id:guid}/archive", async (Guid id, ArchiveOpportunityRequest request, AppDbContext db, ApprovedOpportunityCache approvedCache) =>
        {
            var opportunity = await db.Opportunities.FindAsync(id);
            if (opportunity is null)
            {
                return Results.NotFound();
            }

            if (opportunity.Status != OpportunityStatus.Approved)
            {
                return Results.BadRequest(new { message = "Only an Approved opportunity can be archived." });
            }

            opportunity.Status = OpportunityStatus.Archived;
            opportunity.ArchivedAt = DateTime.UtcNow;
            opportunity.ArchiveReason = string.IsNullOrWhiteSpace(request.Reason)
                ? "Manually archived by admin"
                : request.Reason.Trim();
            await db.SaveChangesAsync();
            approvedCache.Invalidate();

            return Results.Ok(ToResponse(opportunity));
        });

        // Manually triggered — not a background job (see the class comment
        // on OpportunitySyncService). Synced rows land as Pending, same
        // review as the fake seed data; nothing here is auto-published.
        // Since 2026-12-07 this searches field by field
        // (OpportunitySyncService.PrioritySearchTerms) instead of taking the
        // newest listings nationwide.
        group.MapPost("/sync-ausbildung", async (OpportunitySyncService syncService) =>
        {
            var result = await syncService.SyncAusbildungAsync();
            return Results.Ok(new { added = result.Added, addedPerTerm = result.AddedPerTerm, skippedStartPassed = result.SkippedStartPassed });
        });

        // Flags *candidates* for archiving, never archives automatically —
        // see OpportunitySyncService.CheckStaleAusbildungAsync's own comment
        // for why a single miss (or even the bulk re-search itself) isn't a
        // reliable enough signal to act on without a human confirming.
        group.MapPost("/check-stale-ausbildung", async (OpportunitySyncService syncService, ApprovedOpportunityCache approvedCache) =>
        {
            var result = await syncService.CheckStaleAusbildungAsync();
            // Moving a dual study to University changes what matches.
            if (result.MovedToDualStudy > 0)
            {
                approvedCache.Invalidate();
            }
            return Results.Ok(new
            {
                checkedCount = result.Checked,
                candidates = result.Candidates,
                movedToDualStudy = result.MovedToDualStudy,
                errors = result.Errors,
            });
        });

        // AI-assisted University sourcing (built 2026-08-29) — the
        // counterpart to sync-ausbildung above, for a path with no API to
        // sync from. Same discipline: manually triggered, not a background
        // job, and everything lands Pending — see OpportunitySyncService.
        // GenerateUniversityAsync / UniversityResearchService for the
        // source-credibility design.
        // Optional ?fields=electrical-engineering,civil-engineering limits the
        // run to those priority fields (added 2026-12-07).
        group.MapPost("/generate-university", async (OpportunitySyncService syncService, string? fields) =>
        {
            var onlyFields = fields?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            var result = await syncService.GenerateUniversityAsync(onlyFields);
            return Results.Ok(new
            {
                added = result.Added,
                fieldsResearched = result.FieldsResearched,
                fieldsSkipped = result.FieldsSkipped,
                estimatedCostUsd = result.EstimatedCostUsd,
            });
        });
    }
}
