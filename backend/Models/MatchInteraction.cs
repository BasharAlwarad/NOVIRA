namespace Novira.Backend.Models;

// Passive signals for one (user, opportunity) pair — step 2 of
// docs/engineering/studies/Match-Activity-Study.md §8. Deliberately only two things, per the study's
// §4 "log a few, deliberately" table:
// - when the match first appeared in the user's /matches list (needed to
//   tell "new matches I never acted on" apart from ones decided on, and for
//   a per-opportunity dismiss rate later);
// - when, and how often, they clicked through to the official listing —
//   the closest thing to "probably applied" when they forget to mark it,
//   which step 3's "did you apply?" prompt will use.
// No dwell time, scrolling or per-page-view logging: weak signals (people
// often browse for a friend or relative) for a real privacy cost.
//
// One row per pair, updated in place — unlike MatchEvent, the history of
// these isn't interesting beyond first/last/count. Cascades with the user
// (account deletion); Restrict on Opportunity, same as MatchActivity.
public class MatchInteraction
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required Guid OpportunityId { get; set; }

    // "Listed", not "seen": /matches returned it to the user (paginated
    // cards below "Show more" count too). Blurred Free-tier matches are
    // never returned, so they're never recorded.
    public DateTime FirstShownAt { get; set; } = DateTime.UtcNow;

    public DateTime? FirstOpenedSourceAt { get; set; }
    public DateTime? LastOpenedSourceAt { get; set; }
    public int OpenedSourceCount { get; set; }
}
