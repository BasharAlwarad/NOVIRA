namespace Novira.Backend.Models;

// Mirrors frontend/src/types/assessment.ts's WorkExperience exactly.
public enum WorkExperience
{
    None,
    LessThanTwoYears,
    TwoToFiveYears,
    MoreThanFiveYears,
}

// Mirrors frontend/src/types/assessment.ts's DesiredPath exactly. Note this
// is a different, larger set than Models/Opportunity.cs's OpportunityPath
// (University/Ausbildung only) — a user can want Employment or be Unsure,
// an opportunity can't.
public enum DesiredPath
{
    University,
    Ausbildung,
    Employment,
    Unsure,
}

// Mirrors frontend/src/types/assessment.ts's LanguageCertificateStatus exactly.
public enum LanguageCertificateStatus
{
    None,
    CertifiedGerman,
    CertifiedEnglish,
    CertifiedBoth,
}

// Mirrors frontend/src/types/assessment.ts's PassportStatus exactly.
public enum PassportStatus
{
    Yes,
    No,
    Expired,
}

// Mirrors frontend/src/types/assessment.ts's GermanyConnection exactly —
// a multi-select on the frontend, stored here as a native Postgres array.
public enum GermanyConnection
{
    None,
    VisitedBefore,
    LivedStudiedTrainedBefore,
    FamilyInGermany,
    FriendsInGermany,
    AttendedGermanSchoolOrInstitute,
    PriorApplicationOrContact,
    GermanHeritage,
}

// Mirrors frontend/src/types/assessment.ts's FinancialSituation exactly.
public enum FinancialSituation
{
    LessThan5000,
    Between5000And12000,
    MoreThan12000,
    Unsure,
}

// Mirrors frontend/src/types/assessment.ts's StartTimeline exactly.
public enum StartTimeline
{
    AsSoonAsPossible,
    SixToTwelveMonths,
    MoreThanAYear,
    StillExploring,
}

// Mirrors frontend/src/types/assessment.ts's RegionFlexibility exactly.
public enum RegionFlexibility
{
    MajorCitiesOnly,
    OpenToAnyRegion,
    NotSureYet,
}

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Email { get; set; }
    public string? FullName { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Tier 1 profile snapshot — captured (and overwritten) at email-capture
    // time. Self-reported, no verification of any kind yet: this is Level 1
    // of the eventual user-data model (self-report -> document verification
    // -> human verification -> future AI/human interview), and deliberately
    // stops there for now. All nullable since the profile may be partial or
    // not yet captured for a given row.
    public string? Country { get; set; }
    public string? Age { get; set; }
    public EducationLevel? HighestEducation { get; set; }
    public string? OccupationField { get; set; }
    // Fields the user would like to move into, up to 3 (optional) —
    // docs/engineering/studies/Matching-Algorithm-Study.md §10, added 2026-12-06. OccupationField
    // above is their background (a fact, which an approved document can
    // override); these are a wish, so no document ever overrides them.
    // Used only for matching Ausbildung and bachelor's programmes.
    public List<string>? TargetOccupationFields { get; set; }
    public WorkExperience? WorkExperience { get; set; }
    public DesiredPath? DesiredPath { get; set; }
    public LanguageLevel? GermanLevel { get; set; }
    public LanguageLevel? EnglishLevel { get; set; }
    public LanguageCertificateStatus? LanguageCertificate { get; set; }
    public PassportStatus? PassportStatus { get; set; }
    public List<GermanyConnection>? GermanyConnection { get; set; }
    public FinancialSituation? FinancialSituation { get; set; }
    public StartTimeline? StartTimeline { get; set; }
    public RegionFlexibility? RegionFlexibility { get; set; }
    public DateTime? ProfileUpdatedAt { get; set; }

    // When the one-time "Welcome to NOVIRA" message was sent — on the first
    // successful magic-link sign-in, never at link-request time (anyone can
    // type someone else's email into the request form). Null until then.
    // Added 2026-12-03; the migration backfills it for every account that
    // had already signed in, so only genuinely new sign-ins get welcomed.
    public DateTime? WelcomedAt { get; set; }

    // Level 3 of the four-level user-data model — populated only when an
    // admin clicks Approve on a document (DocumentsAdminEndpoints), never
    // from AI extraction alone. This is a deliberate extension of, not an
    // exception to, the "never silently overwrite identity fields from AI
    // judgment alone" rule on AiNameMatchesProfile (see UserDocument.cs) —
    // an explicit human Approve action isn't silent. Matching prefers a
    // Verified* value over its Level-1 self-reported counterpart when
    // present (see MatchingService). Not retroactively backfilled for
    // documents approved before this existed.
    public string? VerifiedFullName { get; set; }
    public string? VerifiedDateOfBirth { get; set; } // ISO 8601 string, same convention as document expiry dates
    public string? VerifiedNationality { get; set; }
    public string? VerifiedPassportNumber { get; set; }
    public string? VerifiedPassportExpiryDate { get; set; }
    public PassportStatus? VerifiedPassportStatus { get; set; } // derived from VerifiedPassportExpiryDate vs today
    public EducationLevel? VerifiedHighestEducation { get; set; }
    public string? VerifiedFieldOfStudy { get; set; }
    public LanguageLevel? VerifiedGermanLevel { get; set; }
    public LanguageLevel? VerifiedEnglishLevel { get; set; }
    // Added 2026-09-11 to close a real gap: OccupationField is the primary
    // hard filter in MatchingService, and until now it had no Verified*
    // counterpart at all — every other Verified* field above already won
    // over its self-reported counterpart in matching, but occupation field
    // never could, no matter how many documents got approved. Plain string
    // (not a duplicated 110-value C# enum), matching User.OccupationField's
    // own type — see Opportunity.cs's comment on why. Populated only from
    // an approved EducationCertificate, and only when the AI extraction is
    // confident enough to pick one of the 110 canonical values — see
    // DocumentVerificationService's schema and ApplyVerifiedDataFromDocument
    // for the "drop rather than guess" gate, same discipline as
    // OccupationFieldMapper.cs.
    public string? VerifiedOccupationField { get; set; }
    // Whether an Approved LanguageCertificate document exists for this
    // account (added 2026-09-11, same gap as above) — MatchingService's
    // certified-proof soft-factor bonus previously only ever checked the
    // self-reported LanguageCertificate dropdown, even when an approved
    // certificate document already proved it directly. Additive with the
    // self-report (an OR, not an override) — a verified certificate should
    // never make the bonus disappear, only add confidence to it.
    public bool VerifiedHasCertifiedLanguageProof { get; set; }
    public DateTime? VerifiedDataUpdatedAt { get; set; }

    // Set when an admin flags one of this user's documents "FlaggedRed"
    // (UserDocument.ReviewStatus) — a suspected-fraud signal that lives on
    // the user, not just the document, since one fraudulent document is a
    // signal about the person. Distinct from a document being merely
    // Denied (legitimate but insufficient, invites a reupload). Blocks
    // further self-service document uploads (see DocumentsEndpoints) until
    // an admin manually clears it — there is deliberately no self-service
    // unflag path. An admin clears it by reverting the offending document
    // back to PendingReview (PATCH /admin/users/{userId}/documents/{id}
    // with status PendingReview, built 2026-11-29) — this re-derives
    // FraudFlagged from every other document still on file, same
    // full-re-derivation discipline as RecomputeVerifiedData, rather than
    // blindly clearing a flag a different document still legitimately earns.
    public bool FraudFlagged { get; set; }
    public DateTime? FraudFlaggedAt { get; set; }
    public string? FraudFlagNote { get; set; }

    // The account-deletion cooling-off flow (built 2026-10-04) — set only
    // once ownership has been re-proven via AccountDeletionToken (see its
    // own comment), never at request time. A non-null DeletionScheduledFor
    // is what every "is this account pending deletion" check actually
    // tests; the real, permanent deletion is a lazy sweep (no scheduler
    // infra in this app) that runs at /auth/verify for this specific user
    // and in bulk whenever the admin user list loads — see AccountEndpoints.cs.
    public DateTime? DeletionRequestedAt { get; set; }
    public DateTime? DeletionScheduledFor { get; set; }
    public string? DeletionReason { get; set; }

    // Inactive-account rule (InactiveAccountService, decided 2026-12-04).
    // LastActiveAt = the last day the user used the app while signed in
    // (SessionAuthFilter writes it at most once a day); null for an email
    // captured on /leads that never signed in, where CreatedAt counts
    // instead. InactivityWarnedAt = when the "your account will be deleted"
    // email went out; any later activity clears it.
    public DateTime? LastActiveAt { get; set; }
    public DateTime? InactivityWarnedAt { get; set; }

    // B3 free trial (decided 2026-12-07, built 2026-12-09): 14 days of full
    // Bronze from the first sign-in, only for someone who has never paid.
    // Null = no trial (accounts from before the trial existed, or a first
    // purchase came first). Never a Purchase row: the trial must not count
    // as a payment for carry-up credits, upgrade options or revenue — see
    // EffectiveTierCalculator.ComputeWithTrial.
    public DateTime? TrialEndsAt { get; set; }

    // G6 (2026-12-21): notification email types this user turned off (on
    // /account or through an email's unsubscribe link). None = all on.
    // Sign-in and account-deletion emails are not in here: they always go.
    public EmailCategory EmailOptOut { get; set; }
}
