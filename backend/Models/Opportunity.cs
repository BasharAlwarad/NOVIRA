namespace Novira.Backend.Models;

public enum OpportunityPath
{
    University,
    Ausbildung,
}

// Archived appended 2026-10-11, same append-only discipline as
// OpportunitySource below (Postgres stores this as a raw integer) — a
// listing the source has removed (or the admin has manually retired),
// distinct from Denied (never should have been shown) or Pending (not yet
// reviewed). Deliberately excluded from every matching path the exact same
// way Pending/Denied already are (all three query sites filter
// Status == Approved), so a listing going Archived needs zero changes to
// MatchingService itself. Never deleted — MatchActivity/CvRequest rows
// referencing it (Restrict-on-delete FKs, see their own comments) must keep
// resolving against real historical data, not a vanished row.
public enum OpportunityStatus
{
    Pending,
    Approved,
    Denied,
    Archived,
}

// AiResearch appended at the end (2026-08-29) — Postgres stores this column
// as a raw integer (see the LanguageLevel comment below), so appending a
// new member is safe; inserting one in the middle would silently
// reinterpret every already-persisted row's Source under new numbering.
public enum OpportunitySource
{
    Manual,
    Bundesagentur,
    AiResearch,
}

// Mirrors frontend/src/types/assessment.ts LanguageLevel, corrected in two
// ways the frontend's plain string enum can't express:
// 1. Ordering — the frontend declares "Beginner" last, after C1Plus, which
//    would silently break ordinal (userLevel >= requiredLevel) comparisons
//    if copied verbatim.
// 2. Cross-scale interleaving — the frontend actually uses TWO disjoint
//    subsets of this enum for two different questions: `germanLevel` only
//    ever offers the CEFR options (None/A1/A2/B1/B2/C1/C1Plus), while
//    `englishLevel` only ever offers the casual options
//    (Beginner/Intermediate/Advanced/Fluent) — the two scales never mix on
//    the frontend. But Opportunity.RequiredEnglishLevel needs to be
//    comparable against a user's self-reported (casual-scale) English
//    level, and real opportunity data states English requirements in CEFR
//    terms (e.g. DAAD listings say "English B2"). So the casual terms are
//    interleaved near their commonly-accepted CEFR equivalent
//    (Beginner≈A1, Intermediate≈B1, Advanced≈C1) — deliberately NOT
//    aliased to the exact same integer value as a same-named approach
//    might suggest, because C# resolves an enum value back to a name using
//    whichever member was declared first for that value, so a stored
//    EnglishLevel.Beginner could round-trip out of the database as "A1"
//    instead of "Beginner" if the two shared a value. Every member here has
//    a unique value; the interleaving is an approximation for ordinal
//    comparison, not an official mapping — revisit if it proves too coarse.
//
// WARNING: Postgres stores enum columns as raw integers (RequiredGermanLevel,
// RequiredEnglishLevel on Opportunity; GermanLevel, EnglishLevel on User).
// Changing a member's underlying value here silently reinterprets every
// already-persisted row under the new numbering — there is no migration
// that fixes this automatically. If you renumber this enum, clear and
// re-sync/re-curate Opportunities (OpportunitySeeder was retired 2026-08-12
// once real data existed — see Program.cs) and re-capture or fix any User
// rows with these fields set. This bit us once
// already (2026-08-06) when Intermediate/Advanced/Fluent were added.
public enum LanguageLevel
{
    None = 0,
    A1 = 1,
    Beginner = 2,
    A2 = 3,
    B1 = 4,
    Intermediate = 5,
    B2 = 6,
    C1 = 7,
    Advanced = 8,
    C1Plus = 9,
    Fluent = 10, // near-native — top of the scale
}

// Mirrors frontend/src/types/assessment.ts EducationLevel exactly (declaration order preserved).
public enum EducationLevel
{
    HighSchool,
    TechnicalDiploma,
    Bachelors,
    Masters,
    Doctorate,
}

public class Opportunity
{
    public Guid Id { get; set; } = Guid.NewGuid();

    // Identity / display
    public required string Title { get; set; }
    public required string Provider { get; set; }
    public required OpportunityPath Path { get; set; }
    public string? Location { get; set; }
    public string? Description { get; set; }
    public string? SourceUrl { get; set; }

    // Source tracking — for real sync + dedupe later, unused by hand-curated/fake entries.
    public OpportunitySource Source { get; set; } = OpportunitySource.Manual;
    public string? SourceRef { get; set; }

    // Matching fields — same vocabulary as AssessmentAnswers so comparisons
    // are direct, not freeform text a human/LLM has to interpret.
    // Plain string matching the frontend's 110-value OccupationField string
    // enum by key (e.g. "mechatronics-technician") — deliberately NOT a
    // duplicated 110-entry C# enum, since two independently-maintained
    // 110-entry lists are guaranteed to drift apart.
    public string? OccupationField { get; set; }
    public LanguageLevel? RequiredGermanLevel { get; set; }
    public LanguageLevel? RequiredEnglishLevel { get; set; }
    public bool RequiresCertifiedLanguageProof { get; set; }
    public EducationLevel? MinEducationLevel { get; set; }
    public int? MonthlyCompensationEur { get; set; } // Ausbildung
    public int? TuitionFeeEur { get; set; } // University — 0 for tuition-free public unis
    public DateOnly? StartDate { get; set; }
    public DateOnly? ApplicationDeadline { get; set; }

    // Review
    public OpportunityStatus Status { get; set; } = OpportunityStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    // Archiving (built 2026-10-11) — see OpportunityStatus.Archived's own
    // comment for why this exists instead of deletion.
    public DateTime? ArchivedAt { get; set; }
    public string? ArchiveReason { get; set; }

    // The Bundesagentur stale-check's own counter (OpportunitySyncService.cs)
    // — consecutive times this listing's SourceRef was absent from a fresh
    // re-search. Flags a candidate for admin confirmation at 2, rather than
    // auto-archiving on a single miss, since the search API only returns
    // "its largest, most recent page" (see BundesagenturJobsucheClient's own
    // comment) — a still-live listing can genuinely be absent from one
    // check just by not being in that page, not because it's actually gone.
    // Reset to 0 the moment a listing is found again. Always 0 for
    // non-Bundesagentur rows — nothing else sets it.
    public int StaleCheckMissCount { get; set; }

    // A dual-study programme (Duales Studium): a bachelor's degree combined
    // with paid company training. Stored under University, since it's a
    // degree that needs a school certificate giving university access
    // (docs/engineering/studies/Matching-Algorithm-Study.md §11, added 2026-12-06). Set by the
    // Bundesagentur sync and the listing check from the API's
    // ausbildungsart.
    public bool IsDualStudy { get; set; }
}
