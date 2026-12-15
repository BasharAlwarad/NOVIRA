using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

// RelatedField: set when the teaser is in a related field, not the user's
// own (docs/engineering/studies/Matching-Algorithm-Study.md §9) — only when that path has no
// exact-field match.
// TargetField: set when the teaser is in a field the user would like to
// move into (§10).
public record MatchTeaser(
    string Title, string? Location, string Path, string FitLabel, string? RelatedField = null, string? TargetField = null);

// The *RelatedCount values are the part of each count that comes from
// related fields (§9) — already included in AusbildungCount/UniversityCount,
// shown separately so nothing reads as inflated.
public record OpportunityCountsResponse(
    int AusbildungCount,
    int UniversityCount,
    MatchTeaser? TopMatch,
    int AusbildungRelatedCount = 0,
    int UniversityRelatedCount = 0,
    // G11 career outlook (2026-12-09): approved listings in the visitor's
    // own occupation field, all paths, before any profile filter.
    int? FieldListingCount = null);

// §1.6 item 4 field pages (2026-12-15): open approved listings in one
// occupation field, per path. Counts only, nothing about any listing.
public record FieldCountsResponse(string Field, int AusbildungCount, int UniversityCount);

/// <summary>
/// The public, count-only counterpart to /admin/match-preview — this is
/// what the result page's real "matching opportunities" numbers call.
/// Returns counts plus, since 2026-12-06, a teaser of ONE real match
/// (docs/product/App-Review.md A6, founder's decision D2 — relaxes docs/product/Plan.md §4's
/// staged reveal): the top match in the path the result page leads with,
/// the same listing a new Free account would see first. Title, city, path
/// and fit label only — no provider, description or link, so the public
/// endpoint can't be used to page through the catalogue. No admin key: this runs for anyone who's completed the
/// assessment, not just the founder, so it's rate-limited instead
/// (defense-in-depth alongside the frontend's own per-visitor limiter, same
/// two-layer pattern as /leads — see CLAUDE.md).
/// </summary>
public static class OpportunityCountsEndpoints
{
    public static void MapOpportunityCountsEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/opportunity-counts", async (ProfileSnapshot profile, AppDbContext db, ApprovedOpportunityCache approvedCache) =>
        {
            // Never saved — MatchingService only reads profile fields off
            // this object, so a plain in-memory User (not tracked, not
            // persisted) is all this preview needs.
            var previewProfile = new User
            {
                Email = "preview@novira.internal",
                Country = profile.Country,
                Age = profile.Age,
                HighestEducation = profile.HighestEducation,
                OccupationField = profile.OccupationField,
                WorkExperience = profile.WorkExperience,
                DesiredPath = profile.DesiredPath,
                GermanLevel = profile.GermanLevel,
                EnglishLevel = profile.EnglishLevel,
                LanguageCertificate = profile.LanguageCertificate,
                PassportStatus = profile.PassportStatus,
                GermanyConnection = profile.GermanyConnection,
                FinancialSituation = profile.FinancialSituation,
                StartTimeline = profile.StartTimeline,
                RegionFlexibility = profile.RegionFlexibility,
                TargetOccupationFields = ProfileSnapshotExtensions.CleanTargetFields(
                    profile.TargetOccupationFields, profile.OccupationField),
            };

            var approvedOpportunities = await approvedCache.GetAsync(db);

            var matches = MatchingService.Match(previewProfile, approvedOpportunities);

            var ausbildungCount = matches.Count(m => m.Path == OpportunityPath.Ausbildung);
            var universityCount = matches.Count(m => m.Path == OpportunityPath.University);

            // Same choice as /matches' landing tab, and `matches` is sorted
            // best first, so this is that path's top match.
            var leadPath = MatchingEndpoints.DefaultSection(profile.DesiredPath,
            [
                new PathCount("Ausbildung", ausbildungCount),
                new PathCount("University", universityCount),
            ]);
            var top = matches.FirstOrDefault(m => m.Path.ToString() == leadPath);

            return Results.Ok(new OpportunityCountsResponse(
                AusbildungCount: ausbildungCount,
                UniversityCount: universityCount,
                TopMatch: top is null ? null : new MatchTeaser(
                    top.Title, top.Location, top.Path.ToString(), top.FitLabel, top.RelatedOccupationField, top.TargetOccupationField),
                AusbildungRelatedCount: matches.Count(m => m.Path == OpportunityPath.Ausbildung && m.RelatedOccupationField is not null),
                UniversityRelatedCount: matches.Count(m => m.Path == OpportunityPath.University && m.RelatedOccupationField is not null),
                FieldListingCount: FieldListingCount(profile.OccupationField, approvedOpportunities)));
        })
        .RequireRateLimiting("opportunity-counts");

        // Public field pages (/fields/<slug>): the Next.js server fetches this
        // at most once an hour per page. Any slug-shaped value is accepted
        // (the backend keeps no field list); an unknown field counts 0.
        app.MapGet("/opportunity-counts/by-field/{field}", async (string field, AppDbContext db, ApprovedOpportunityCache approvedCache) =>
        {
            if (!IsFieldSlug(field))
            {
                return Results.Json(new { message = "Unknown occupation field." }, statusCode: StatusCodes.Status400BadRequest);
            }

            var open = OpenListingsInField(field, await approvedCache.GetAsync(db), DateOnly.FromDateTime(DateTime.UtcNow));
            return Results.Ok(new FieldCountsResponse(
                field,
                open.Count(o => o.Path == OpportunityPath.Ausbildung),
                open.Count(o => o.Path == OpportunityPath.University)));
        })
        .RequireRateLimiting("opportunity-counts");
    }

    public static bool IsFieldSlug(string field) =>
        field.Length is > 0 and <= 60 && field.All(c => c is (>= 'a' and <= 'z') or '-');

    // Same rule as MatchingService's hard filter: a passed deadline is never counted.
    public static List<Opportunity> OpenListingsInField(string field, IEnumerable<Opportunity> approvedOpportunities, DateOnly today) =>
        approvedOpportunities
            .Where(o => o.OccupationField == field && !(o.ApplicationDeadline is { } deadline && deadline < today))
            .ToList();

    // G11: how many approved listings carry this occupation field. Null
    // when the field is unknown, so the card shows nothing rather than 0.
    public static int? FieldListingCount(string? occupationField, IEnumerable<Opportunity> approvedOpportunities) =>
        string.IsNullOrWhiteSpace(occupationField)
            ? null
            : approvedOpportunities.Count(o => o.OccupationField == occupationField);
}
