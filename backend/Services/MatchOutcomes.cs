using Novira.Backend.Models;

namespace Novira.Backend.Services;

// "Reached at least" for one application, shared by the user's own funnel
// (GET /match-funnel) and the founder analytics (GET /admin/match-analytics)
// so both count the same way. The current status alone can't tell that a
// rejected application had an interview first, so the MatchEvent history is
// consulted — but only for matches that have since closed (rejected, no
// response, withdrawn/declined). A match moved back to an earlier stage is
// treated as a correction ("I tapped Interview by mistake") and counts
// where it is now.
public static class MatchOutcomes
{
    public static bool IsClosed(MatchStatus status) =>
        status is MatchStatus.Rejected or MatchStatus.NoResponse or MatchStatus.Withdrawn;

    public static bool ReachedInterview(MatchActivity activity, bool everInterviewOrOffer) =>
        activity.Status is MatchStatus.Interview or MatchStatus.Offer
        || (IsClosed(activity.Status) && everInterviewOrOffer);

    public static bool ReachedOffer(MatchActivity activity, bool everOffer) =>
        activity.Status == MatchStatus.Offer
        || (IsClosed(activity.Status) && everOffer);
}
