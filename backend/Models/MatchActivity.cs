namespace Novira.Backend.Models;

// What a user has decided about one of their matches (docs/engineering/studies/Match-Activity-Study.md
// §3). Started 2026-10-02 as a bare "I applied" marker; widened 2026-12-04
// to a small set of self-reported states, kept deliberately short — the
// research behind both rounds found that trackers with many stages get
// abandoned, and NOVIRA can't verify any of these (outcomes happen directly
// between the user and the employer/university). Everything here is
// self-reported and must be labelled that way wherever it's shown.
//
// Stored as a string in the database (AppDbContext), not an int, so new
// values can be added anywhere in this list without renumbering, and the
// raw rows stay readable when analysed later.
public enum MatchStatus
{
    // Before applying
    Saved,
    NotInterested,
    // In progress
    Applied,
    Interview,
    // Closed outcomes
    Offer,
    Rejected,
    NoResponse,
    Withdrawn,
}

// The current state for one (user, opportunity) pair. Absence of a row means
// "not decided yet". Clearing a status still deletes this row, but every
// change — including the clear — is also written to MatchEvent, so the
// user's history survives (the study's "store events, not just the current
// state" point). Deliberately not tied to CvRequest — most real applications
// (University, most Ausbildung) don't need NOVIRA's CV-generation help at
// all, so this has to work for any match.
public class MatchActivity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required Guid OpportunityId { get; set; }

    public MatchStatus Status { get; set; } = MatchStatus.Applied;

    // A fixed key from MatchStatusReasons (only for NotInterested/Rejected),
    // plus a short free-text note only when that key is "Other". Free text is
    // kept short and is never fed into automated advice — it can contain
    // sensitive things (docs/engineering/studies/Match-Activity-Study.md §7).
    public string? Reason { get; set; }
    public string? ReasonNote { get; set; }

    // When the user first said they'd applied. Kept as they move on to
    // Interview/Offer/etc.; null for Saved/NotInterested.
    public DateTime? AppliedAt { get; set; }
    public DateTime StatusChangedAt { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Snapshotted at first-mark time, not joined live — same reasoning as
    // CvRequest's own OpportunityTitle/Provider snapshot (built 2026-10-11,
    // for the opportunity-archiving feature): once an opportunity is
    // archived, /matches stops returning it at all (it's filtered to
    // Status == Approved, same as every other matching path), so this row
    // needs its own display data to keep showing up in the user's history
    // instead of silently losing its title/provider/path.
    public required string OpportunityTitle { get; set; }
    public required string OpportunityProvider { get; set; }
    public required OpportunityPath OpportunityPath { get; set; }
}

// Append-only history of every status change (docs/engineering/studies/Match-Activity-Study.md §4).
// Never updated or deleted except by account deletion (cascade). Each row
// carries a snapshot of why the match was shown at that moment — the fit
// label, its factors, and the profile values matching used — because
// matching is recomputed fresh on every request: without the snapshot a
// later analysis couldn't tell whether a rejection happened while the user
// was B1 or after they'd reached B2.
public class MatchEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required Guid OpportunityId { get; set; }

    // Null FromStatus = first decision on this match; null ToStatus = the
    // user cleared their status.
    public MatchStatus? FromStatus { get; set; }
    public MatchStatus? ToStatus { get; set; }
    public string? Reason { get; set; }
    public string? ReasonNote { get; set; }
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;

    // Null when the opportunity no longer passes matching (or is archived)
    // at the moment of the change.
    public string? FitLabel { get; set; }
    public string? FitFactorsJson { get; set; }
    public required string ProfileSnapshotJson { get; set; }
}

// The fixed reason lists offered for NotInterested and Rejected. Keys are
// stored; labels live in the frontend. Each NotInterested key maps to a
// profile field or matching factor, which is what makes it usable for
// advice later (docs/engineering/studies/Match-Activity-Study.md §5).
public static class MatchStatusReasons
{
    public const string Other = "Other";

    public static readonly IReadOnlySet<string> NotInterested = new HashSet<string>
    {
        "WrongField", "WrongLocation", "PayOrCost", "LanguageTooHigh",
        "StartDate", "NotMyPath", Other,
    };

    public static readonly IReadOnlySet<string> Rejected = new HashSet<string>
    {
        "Language", "DocumentsOrRecognition", "Qualifications",
        "VisaOrResidence", "PositionFilled", "NoReasonGiven", Other,
    };

    public static IReadOnlySet<string>? For(MatchStatus status) => status switch
    {
        MatchStatus.NotInterested => NotInterested,
        MatchStatus.Rejected => Rejected,
        _ => null,
    };

    public static bool IsAfterApplying(MatchStatus status) =>
        status is MatchStatus.Applied or MatchStatus.Interview or MatchStatus.Offer
            or MatchStatus.Rejected or MatchStatus.NoResponse or MatchStatus.Withdrawn;
}
