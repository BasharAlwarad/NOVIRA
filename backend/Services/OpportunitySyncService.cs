using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

// Real cost/scope visibility for one Generate University run (added
// 2026-08-30, see OpportunitySyncService's cost-control comments below) —
// surfaced up to the admin UI so a run's actual spend is never a guess.
public record UniversityGenerationResult(
    int Added, int FieldsResearched, int FieldsSkipped, long InputTokens, long OutputTokens, decimal EstimatedCostUsd);

// A likely-stale Approved Bundesagentur listing, surfaced for an admin to
// confirm archiving — never archived automatically (see
// CheckStaleAusbildungAsync's own comment for why).
public record StaleCandidate(Guid OpportunityId, string Title, string Provider, int MissCount);

public record ListingCheckResult(int Checked, List<StaleCandidate> Candidates, int MovedToDualStudy, int Errors);

/// <summary>
/// Fetches real Ausbildung listings from the Bundesagentur Jobsuche API and
/// upserts them as Pending Opportunity rows, going through the same
/// approve/deny admin review as the fake seed data — nothing synced is ever
/// auto-published. Manually triggered (POST /admin/opportunities/sync), not
/// a background job, per the "review roughly daily, no scheduler needed yet"
/// plan (CLAUDE.md/Plan.md §8).
///
/// Also owns University generation (GenerateUniversityAsync below, added
/// 2026-08-29) — same "one orchestrator that knows how to add Opportunity
/// rows to the DB" role, just backed by UniversityResearchService's AI
/// research instead of a government API.
/// </summary>
public class OpportunitySyncService(
    BundesagenturJobsucheClient client,
    UniversityResearchService universityResearch,
    AppDbContext db,
    ILogger<OpportunitySyncService> logger)
{
    // Job-title searches for the per-field sync (MVP G1, 2026-12-07). Before,
    // the sync took only the newest 25 listings in all of Germany, so which
    // fields got listings was luck (41 Approved Ausbildung rows over 19
    // fields). Each term was checked live on 2026-12-07 to return the
    // intended training title. The term only chooses what to fetch: the
    // field is still set by OccupationFieldMapper from the listing itself,
    // never from the term. The list covers the fields in the Bundesagentur's
    // shortage list that Egyptian applicants most often pick, plus dual
    // study for the three engineering degrees (a bachelor's with company
    // training, open to applicants without a prior degree).
    public static readonly string[] PrioritySearchTerms =
    [
        "Pflegefachmann",                               // nursing
        "Altenpflegehelfer",                            // elderly-care
        "Elektroniker Energie- und Gebäudetechnik",     // electrician
        "Elektroniker Betriebstechnik",                 // electronics-technician
        "Mechatroniker",                                // mechatronics-technician
        "Kraftfahrzeugmechatroniker",                   // automotive-mechatronics
        "Industriemechaniker",                          // industrial-mechanic
        "Zerspanungsmechaniker",                        // toolmaking-precision-mechanic
        "Anlagenmechaniker Sanitär",                    // plumbing-heating
        "Mechatroniker Kältetechnik",                   // hvac-refrigeration
        "Hotelfachmann",                                // hotel-management
        "Koch",                                         // culinary-arts
        "Restaurants und Veranstaltungsgastronomie",    // restaurant-food-service
        "Fachinformatiker Anwendungsentwicklung",       // software-development
        "Fachinformatiker Systemintegration",           // it-support-networking
        "Fachinformatiker Daten- und Prozessanalyse",   // data-cybersecurity
        "Fachkraft Lagerlogistik",                      // warehouse-supply-chain
        "Kaufmann Büromanagement",                      // office-administration
        "Industriekaufmann",                            // industrial-clerk
        "Kaufmann Einzelhandel",                        // retail-sales
        "Medizinische Fachangestellte",                 // medical-technician
        "Berufskraftfahrer",                            // commercial-driving
        "Elektrotechnik Duales Studium",                // electrical-engineering (dual)
        "Maschinenbau Duales Studium",                  // mechanical-engineering (dual)
        "Bauingenieurwesen Duales Studium",             // civil-engineering (dual)
    ];

    // Per search term. 25 terms × 10 = at most 250 new Pending rows per run
    // for the founder to review; already-known listings are skipped.
    private const int ListingsPerTerm = 10;

    // SkippedStartPassed: listings left out because their start date had passed.
    public record AusbildungSyncResult(int Added, Dictionary<string, int> AddedPerTerm, int SkippedStartPassed = 0);

    public async Task<AusbildungSyncResult> SyncAusbildungAsync(
        IReadOnlyList<string>? searchTerms = null, CancellationToken cancellationToken = default)
    {
        var terms = searchTerms is { Count: > 0 } ? searchTerms : PrioritySearchTerms;

        // One query for every known reference instead of one per listing
        // (each round trip to the West US database is ~170 ms).
        var knownRefs = (await db.Opportunities
                .Where(o => o.Source == OpportunitySource.Bundesagentur && o.SourceRef != null)
                .Select(o => o.SourceRef!)
                .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.Ordinal);

        var addedPerTerm = new Dictionary<string, int>();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var skippedStartPassed = 0;
        foreach (var term in terms)
        {
            List<JobsucheListing> listings;
            try
            {
                listings = await client.SearchAusbildungAsync(ListingsPerTerm, term, cancellationToken);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or System.Text.Json.JsonException)
            {
                // One failed search must not lose the others.
                logger.LogWarning(ex, "Bundesagentur search failed for term {Term}.", term);
                addedPerTerm[term] = 0;
                continue;
            }

            addedPerTerm[term] = AddNewListings(listings, knownRefs, today, ref skippedStartPassed);
        }

        await db.SaveChangesAsync(cancellationToken);
        return new AusbildungSyncResult(addedPerTerm.Values.Sum(), addedPerTerm, skippedStartPassed);
    }

    // Adds listings not seen before as Pending rows; returns how many.
    private int AddNewListings(List<JobsucheListing> listings, HashSet<string> knownRefs, DateOnly today, ref int skippedStartPassed)
    {
        var added = 0;
        foreach (var listing in listings)
        {
            if (string.IsNullOrWhiteSpace(listing.Referenznummer))
            {
                continue; // Can't dedupe without a stable reference — skip rather than risk duplicates.
            }

            // Also catches the same listing returned by two search terms.
            if (!knownRefs.Add(listing.Referenznummer))
            {
                continue;
            }

            // A place whose start date has passed is not added (founder,
            // 2026-12-22); ExpiredListingArchiver archives ones that pass later.
            if (StartHasPassed(listing, today))
            {
                skippedStartPassed++;
                continue;
            }

            // Dual study (a bachelor's + company training) goes under
            // University — docs/engineering/studies/Matching-Algorithm-Study.md §11.
            var isDualStudy = listing.Ausbildungsart == DualStudy;

            db.Opportunities.Add(new Opportunity
            {
                // "Azubi 2027" alone becomes "Ausbildung 2027: Koch/Köchin" (ListingTitle).
                Title = ListingTitle.Build(listing.StellenangebotsTitel, listing.Hauptberuf),
                Provider = listing.Firma ?? "Unknown employer",
                Path = isDualStudy ? OpportunityPath.University : OpportunityPath.Ausbildung,
                IsDualStudy = isDualStudy,
                Location = listing.Stellenlokationen?.FirstOrDefault()?.Adresse?.Ort,
                Description = BuildDescription(listing),
                SourceUrl = listing.ExterneUrl,
                Source = OpportunitySource.Bundesagentur,
                SourceRef = listing.Referenznummer,
                // Dual-study listings come with no hauptberuf (seen live
                // 2026-12-07), so fall back to the listing's own title
                // (e.g. "Duales Studium Elektrotechnik (B.Eng.)"). Still
                // only a keyword match on the listing's own words; a miss
                // stays null for the admin to tag. Only when hauptberuf is
                // missing: a trade deliberately left unmapped (Chemikant/in)
                // must not pick up a field from words in its ad title.
                OccupationField = string.IsNullOrWhiteSpace(listing.Hauptberuf)
                    ? OccupationFieldMapper.Map(listing.StellenangebotsTitel)
                    : OccupationFieldMapper.Map(listing.Hauptberuf),
                // Per docs/engineering/studies/Matching-Algorithm-Study.md §2.2: Ausbildung has no
                // fixed academic prerequisite beyond a basic school-leaving
                // certificate. This is a well-sourced general default, not a
                // guess about this specific listing — the API's own
                // education-requirement field is inconsistently populated
                // and we don't fabricate a per-listing figure it doesn't
                // actually state.
                MinEducationLevel = EducationLevel.HighSchool,
                // RequiredGermanLevel/RequiredEnglishLevel/MonthlyCompensationEur/
                // ApplicationDeadline are deliberately left null — the live
                // API rarely states these (confirmed 2026-08-09: most
                // listings return "KEINE_ANGABEN" for pay, no deadline
                // field at all). Leaving them null is honest; guessing a
                // plausible-sounding figure would not be.
                StartDate = ParseDate(listing.Eintrittszeitraum?.Von),
                Status = OpportunityStatus.Pending,
            });

            added++;
        }

        return added;
    }

    private const string DualStudy = "DUALES_STUDIUM";

    // Checks every Approved Bundesagentur listing by its own reference
    // number (pc/v4/jobdetails) — rebuilt 2026-12-06. The previous version
    // searched by employer name and looked at the first page only, so a
    // large employer (R+V: ~590 postings) could never be told apart from a
    // gone listing; a direct check on 2026-12-06 found 7 of 54 Approved
    // listings already gone that it had never flagged.
    // - "Not found" (404 STELLENANGEBOT_NICHT_GEFUNDEN) counts as gone and
    //   flags the listing at once — still only flagged for the admin to
    //   archive, never archived automatically.
    // - A timeout or server error changes nothing (counted as Errors).
    // - A live listing the API calls a dual study is moved to University
    //   with IsDualStudy set (docs/engineering/studies/Matching-Algorithm-Study.md §11) — this is how
    //   rows synced before that existed get corrected.
    public async Task<ListingCheckResult> CheckStaleAusbildungAsync(
        CancellationToken cancellationToken = default)
    {
        var approved = await db.Opportunities
            .Where(o => o.Status == OpportunityStatus.Approved
                && o.Source == OpportunitySource.Bundesagentur
                && o.SourceRef != null)
            .ToListAsync(cancellationToken);

        var moved = 0;
        var errors = 0;
        foreach (var opportunity in approved)
        {
            var result = await client.GetJobDetailsAsync(opportunity.SourceRef!, cancellationToken);
            switch (result.Status)
            {
                case JobDetailsStatus.NotFound:
                    opportunity.StaleCheckMissCount++;
                    break;
                case JobDetailsStatus.Live:
                    opportunity.StaleCheckMissCount = 0;
                    if (result.Details?.Ausbildungsart == DualStudy && !opportunity.IsDualStudy)
                    {
                        opportunity.IsDualStudy = true;
                        opportunity.Path = OpportunityPath.University;
                        // The sync wrote "Ausbildung as …" before it knew.
                        if (opportunity.Description?.StartsWith("Ausbildung as ", StringComparison.Ordinal) == true)
                        {
                            opportunity.Description = "Dual study as " + opportunity.Description["Ausbildung as ".Length..];
                        }
                        moved++;
                    }
                    break;
                default:
                    errors++;
                    break;
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        var candidates = approved
            .Where(o => o.StaleCheckMissCount >= 1)
            .Select(o => new StaleCandidate(o.Id, o.Title, o.Provider, o.StaleCheckMissCount))
            .ToList();

        return new ListingCheckResult(approved.Count, candidates, moved, errors);
    }

    // Priority occupation fields — originally the 4 CLAUDE.md's "Real
    // university data" entry says the hand-curated batch already targeted
    // (nursing, IT, engineering, finance), since those were already
    // dominant in the real Ausbildung data (docs/engineering/studies/Matching-Algorithm-Study.md
    // §8's field-prioritization note). Widened 2026-08-30 after a real
    // account with occupationField "hotel-management" got 0 University
    // matches despite 15 Approved rows existing — none of them covered a
    // field that account's profile actually had, a genuine gap in
    // coverage, not a matching-logic bug (see CLAUDE.md for the full
    // diagnosis). Added 4 more fields with real, common German university-
    // degree equivalents: hotel-management (International Hotel/Hospitality
    // Management is a real Bachelor's offered at several German
    // universities), electrical-engineering/civil-engineering (Elektro-
    // technik/Bauingenieurwesen, as common as mechanical engineering), and
    // data-cybersecurity (a real, growing Master's-level field). One
    // research call per field — see UniversityResearchService.ResearchAsync's
    // own comment for why occupationField is set here, server-side, never
    // trusted from the model's own output.
    private static readonly (string Key, string Description)[] PriorityUniversityFields =
    [
        ("nursing", "nursing / healthcare"),
        ("software-development", "computer science / software development"),
        ("mechanical-engineering", "mechanical engineering"),
        ("accounting-finance", "business administration / accounting / finance"),
        ("hotel-management", "hotel management / hospitality management"),
        ("electrical-engineering", "electrical engineering"),
        ("civil-engineering", "civil engineering"),
        ("data-cybersecurity", "data science / cybersecurity"),
    ];

    // Below this many Approved rows, a field is still worth spending on;
    // at or above it, skip — re-researching an already-well-covered field
    // wastes real money for no real gain. Found necessary live 2026-08-30:
    // a full 8-field run re-searched "nursing" (already 5 Approved) at the
    // same cost as a genuinely uncovered field.
    private const int CoverageThreshold = 3;

    // Hard cap on how many fields one click ever researches — bounds the
    // worst case per click regardless of how long PriorityUniversityFields
    // grows in the future (found necessary the same day: widening 4→8
    // fields directly doubled a single click's cost with no ceiling).
    // Uncovered fields are prioritized: this always spends on whatever
    // needs it most, never running out of budget on fields near the end of
    // the list just because of declaration order.
    private const int MaxFieldsPerRun = 3;

    // onlyFields (added 2026-12-07): limit a run to some of the priority
    // fields, so a paid run covers exactly the fields that were approved
    // for it. Unknown keys are ignored; coverage and the per-run cap still apply.
    public async Task<UniversityGenerationResult> GenerateUniversityAsync(
        IReadOnlyCollection<string>? onlyFields = null, CancellationToken cancellationToken = default)
    {
        var approvedCounts = await db.Opportunities
            .Where(o => o.Path == OpportunityPath.University && o.Status == OpportunityStatus.Approved && o.OccupationField != null)
            .GroupBy(o => o.OccupationField!)
            .Select(g => new { Field = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Field, x => x.Count, cancellationToken);

        var fieldsToResearch = PriorityUniversityFields
            .Where(f => onlyFields is not { Count: > 0 } || onlyFields.Contains(f.Key, StringComparer.OrdinalIgnoreCase))
            .Where(f => approvedCounts.GetValueOrDefault(f.Key, 0) < CoverageThreshold)
            .Take(MaxFieldsPerRun)
            .ToList();
        var fieldsSkipped = PriorityUniversityFields.Length - fieldsToResearch.Count;

        var added = 0;
        long totalInputTokens = 0;
        long totalOutputTokens = 0;
        decimal totalEstimatedCostUsd = 0;

        foreach (var (key, description) in fieldsToResearch)
        {
            ResearchOutcome outcome;
            try
            {
                outcome = await universityResearch.ResearchAsync(key, description, cancellationToken);
            }
            catch (Exception ex)
            {
                // One field failing (a transient API error, a malformed
                // response) must not lose the fields that already
                // succeeded — same "don't let one bad item sink the whole
                // run" discipline as SyncAusbildungAsync's per-listing
                // dedupe-skip above.
                logger.LogError(ex, "University research failed for occupation field {Field}.", key);
                continue;
            }

            totalInputTokens += outcome.InputTokens;
            totalOutputTokens += outcome.OutputTokens;
            totalEstimatedCostUsd += outcome.EstimatedCostUsd;

            foreach (var candidate in outcome.Candidates)
            {
                var normalizedProvider = candidate.Provider.Trim().ToLowerInvariant();
                var normalizedTitle = candidate.Title.Trim().ToLowerInvariant();

                // No stable external ID like Bundesagentur's Referenznummer
                // exists for AI-researched candidates, so dedup is on
                // normalized (Provider, Title) instead — across ANY status,
                // not just Pending, so a program already Approved or Denied
                // in a prior run is never re-inserted either.
                var alreadyExists = await db.Opportunities.AnyAsync(o =>
                    o.Path == OpportunityPath.University
                    && o.Provider.ToLower() == normalizedProvider
                    && o.Title.ToLower() == normalizedTitle,
                    cancellationToken);

                if (alreadyExists)
                {
                    continue;
                }

                LanguageLevel? germanLevel = candidate.RequiredGermanLevel is not null
                    && Enum.TryParse<LanguageLevel>(candidate.RequiredGermanLevel, out var parsedGerman)
                    ? parsedGerman
                    : null;
                LanguageLevel? englishLevel = candidate.RequiredEnglishLevel is not null
                    && Enum.TryParse<LanguageLevel>(candidate.RequiredEnglishLevel, out var parsedEnglish)
                    ? parsedEnglish
                    : null;
                EducationLevel? minEducation = candidate.MinEducationLevel is not null
                    && Enum.TryParse<EducationLevel>(candidate.MinEducationLevel, out var parsedEducation)
                    ? parsedEducation
                    : null;
                int? tuitionFee = candidate.TuitionFeeEurText is not null
                    && int.TryParse(candidate.TuitionFeeEurText, out var parsedTuition)
                    ? parsedTuition
                    : null;
                // TryParseExact against the exact ISO format the extraction
                // prompt requests, with InvariantCulture — same ambient-
                // culture fix applied to passport-expiry parsing elsewhere
                // in this app (found in code review 2026-08-28).
                DateOnly? deadline = candidate.ApplicationDeadlineIso is not null
                    && DateOnly.TryParseExact(candidate.ApplicationDeadlineIso, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsedDeadline)
                    ? parsedDeadline
                    : null;

                db.Opportunities.Add(new Opportunity
                {
                    Title = candidate.Title,
                    Provider = candidate.Provider,
                    Path = OpportunityPath.University,
                    Location = candidate.Location,
                    Description = candidate.Description,
                    SourceUrl = candidate.SourceUrl,
                    Source = OpportunitySource.AiResearch,
                    OccupationField = key,
                    RequiredGermanLevel = germanLevel,
                    RequiredEnglishLevel = englishLevel,
                    RequiresCertifiedLanguageProof = candidate.RequiresCertifiedLanguageProof,
                    MinEducationLevel = minEducation,
                    TuitionFeeEur = tuitionFee,
                    ApplicationDeadline = deadline,
                    Status = OpportunityStatus.Pending,
                });

                added++;
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        logger.LogInformation(
            "Generate University run: {FieldsResearched} researched, {FieldsSkipped} skipped (already covered), {Added} added, ~${EstimatedCostUsd} total.",
            fieldsToResearch.Count, fieldsSkipped, added, totalEstimatedCostUsd);

        return new UniversityGenerationResult(
            added, fieldsToResearch.Count, fieldsSkipped, totalInputTokens, totalOutputTokens, totalEstimatedCostUsd);
    }

    private static string BuildDescription(JobsucheListing listing)
    {
        var role = listing.Hauptberuf ?? listing.StellenangebotsTitel ?? "this position";
        var employer = listing.Firma ?? "the employer";
        var location = listing.Stellenlokationen?.FirstOrDefault()?.Adresse?.Ort;
        var kind = listing.Ausbildungsart == DualStudy ? "Dual study" : "Ausbildung";

        return location is null
            ? $"{kind} as {role} at {employer}. Sourced from the Bundesagentur für Arbeit Jobsuche API."
            : $"{kind} as {role} at {employer} in {location}. Sourced from the Bundesagentur für Arbeit Jobsuche API.";
    }

    public static bool StartHasPassed(JobsucheListing listing, DateOnly today) =>
        ParseDate(listing.Eintrittszeitraum?.Von) is { } start && start < today;

    private static DateOnly? ParseDate(string? value) =>
        DateOnly.TryParse(value, out var date) ? date : null;
}
