using Novira.Backend.Models;

namespace Novira.Backend.Services;

// Step 7 of docs/engineering/studies/Match-Activity-Study.md §8, first version: the user's own
// "Not interested" reasons re-order their /matches list. Personal only —
// learning across users (e.g. a listing most people hide) waits for real
// volume; today the founder sees those signals on /admin/match-analytics.
//
// Rules, per the study's §7 (GDPR Art. 22 rule of thumb):
// - Re-order only, never exclude. A match is only ever hidden by the
//   user's own "Not interested".
// - Visible: every match moved down carries a RankingNote saying why, in
//   terms of the user's own marks, and the user undoes it by un-hiding.
// - The fit label is left alone — it describes the listing's published
//   requirements against the profile, which a preference doesn't change.
// - A moved match drops one fit level (a "Strong fit" in a region the user
//   keeps hiding sits after the "Possible fit" matches, not at the bottom).
//   Several reasons on one match still move it only one level.
//
// Applied only on /matches. Counts, digests and the event snapshots keep
// using MatchingService's plain order, which stays the single source of
// truth for what matches.
public static class MatchPreferenceRanker
{
    // Hides in one German state before others there move down. Lower than
    // the 3 the advice tips need: this is a re-order the user can see and
    // undo, not a statement about them.
    private const int LocationMinimum = 2;
    // Same thresholds as the matching tips (MatchInsightsService).
    private const int LanguageMinimum = 3;
    private const int PayMinimum = 3;

    public static int LanguageSignals(List<MatchActivity> activity) =>
        activity.Count(a => (a.Status == MatchStatus.NotInterested && a.Reason == "LanguageTooHigh")
                            || (a.Status == MatchStatus.Rejected && a.Reason == "Language"));

    // Does this opportunity ask for more German/English than the user's
    // marked (verified first) level? Same comparison MatchingService makes.
    public static (bool German, bool English) LanguageAbove(User user, Opportunity opportunity)
    {
        var german = user.VerifiedGermanLevel ?? user.GermanLevel;
        var english = user.VerifiedEnglishLevel ?? user.EnglishLevel;
        return (
            opportunity.RequiredGermanLevel is { } g && (german is not { } ug || ug < g),
            opportunity.RequiredEnglishLevel is { } e && (english is not { } ue || ue < e));
    }

    public static List<MatchResult> Apply(
        User user,
        List<MatchResult> matches,
        List<MatchActivity> activity,
        Dictionary<Guid, Opportunity> opportunitiesById)
    {
        var hidden = activity.Where(a => a.Status == MatchStatus.NotInterested).ToList();
        if (hidden.Count == 0 && LanguageSignals(activity) < LanguageMinimum)
        {
            return matches;
        }

        Opportunity? Find(Guid id) => opportunitiesById.GetValueOrDefault(id);
        var hiddenIds = hidden.Select(a => a.OpportunityId).ToHashSet();

        // Location: German states the user has hidden ≥2 matches in.
        var hiddenStates = hidden
            .Where(a => a.Reason == "WrongLocation")
            .Select(a => GermanStateMapper.ResolveState(Find(a.OpportunityId)?.Location))
            .Where(s => s is not null)
            .GroupBy(s => s!)
            .Where(g => g.Count() >= LocationMinimum)
            .ToDictionary(g => g.Key, g => g.Count());

        var languageSignals = LanguageSignals(activity);

        // Pay/costs: tuition-charging programmes, and Ausbildung pay no
        // higher than the best-paid one they hid for pay. Only from real
        // numbers on the hidden listings; nothing is inferred when they
        // didn't state any.
        var payHidden = hidden.Where(a => a.Reason == "PayOrCost").Select(a => Find(a.OpportunityId)).ToList();
        var payTriggered = payHidden.Count >= PayMinimum;
        var hidTuition = payHidden.Any(o => o?.TuitionFeeEur > 0);
        var hidPayCeiling = payHidden.Where(o => o?.MonthlyCompensationEur is not null)
            .Select(o => o!.MonthlyCompensationEur!.Value)
            .DefaultIfEmpty(-1).Max();

        string? NoteFor(MatchResult match)
        {
            if (hiddenIds.Contains(match.OpportunityId) || Find(match.OpportunityId) is not { } opportunity)
            {
                return null; // the user's own hidden matches aren't re-ranked; they're filtered out client-side
            }

            var state = GermanStateMapper.ResolveState(match.Location);
            if (state is not null && hiddenStates.TryGetValue(state, out var stateCount))
            {
                return $"Shown lower: you've hidden {stateCount} matches in {state} because of their location.";
            }

            if (languageSignals >= LanguageMinimum)
            {
                var (german, english) = LanguageAbove(user, opportunity);
                if (german || english)
                {
                    var language = german && english ? "German and English" : german ? "German" : "English";
                    return $"Shown lower: it asks for a higher {language} level than your profile shows, and language " +
                           $"came up in {languageSignals} matches you hid or were rejected from.";
                }
            }

            if (payTriggered)
            {
                var tuition = hidTuition && opportunity.TuitionFeeEur > 0;
                var lowPay = hidPayCeiling >= 0 && opportunity.MonthlyCompensationEur is { } pay && pay <= hidPayCeiling;
                if (tuition || lowPay)
                {
                    return $"Shown lower: you've hidden {payHidden.Count} matches because of pay or costs, and this one's " +
                           (tuition ? "tuition" : "pay") + " is similar.";
                }
            }

            return null;
        }

        static int Level(string fitLabel) => fitLabel switch
        {
            "Strong fit" => 0,
            "Possible fit" => 1,
            _ => 2,
        };

        return matches
            .Select((match, index) => (Match: match, Index: index, Note: NoteFor(match)))
            // Own field, then fields to move into, then related fields stay
            // in that order (docs/engineering/studies/Matching-Algorithm-Study.md §9/§10).
            .OrderBy(x => x.Match.RelatedOccupationField is not null ? 2 : x.Match.TargetOccupationField is not null ? 1 : 0)
            .ThenBy(x => Level(x.Match.FitLabel) + (x.Note is null ? 0 : 1))
            .ThenBy(x => x.Note is null ? 0 : 1)
            .ThenBy(x => x.Index)
            .Select(x => x.Note is null ? x.Match : x.Match with { RankingNote = x.Note })
            .ToList();
    }
}
