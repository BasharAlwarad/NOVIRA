using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record MatchInsightLink(string Label, string Href, bool External);

// Id changes when the underlying count changes, so a tip the user dismissed
// comes back only if there's genuinely more behind it.
public record MatchInsight(string Id, string Title, string Body, List<MatchInsightLink> Links);

// Rule-based suggestions from a user's own match history
// (docs/engineering/studies/Match-Activity-Study.md §5, step 5). No LLM, same as the Tier 1 verdict
// and matching: every sentence is traceable to the user's own marks or to
// an opportunity's published requirements.
//
// Legal-scope rules (novira-legal-check, 2026-12-04), applied to every tip:
// - Reflect the user's own data and programmes' stated requirements; never
//   an eligibility, visa or "chances" judgement, and no scores/percentages.
// - Pattern tips need at least 3 similar marks, so one rejection never
//   becomes a "pattern". Referral tips (documents/recognition, visa) only
//   point to general, official information and trigger on a single mark.
// - Visa/residence: no advice at all — a licensed immigration lawyer.
// - Only suggest a profile change where it really changes matching:
//   occupation field is a hard filter; language and region only change how
//   well a match fits (MatchingService), and the wording says exactly that.
//   Desired path and money aren't used to narrow matches, so "not my path"
//   and "pay/costs" dismissals produce no user tip — they're a founder
//   signal for matching instead (study §5, step 7).
public static class MatchInsightsService
{
    private const int PatternMinimum = 3;
    private const int MaxInsights = 3;

    public static List<MatchInsight> Build(
        User user,
        List<MatchActivity> activity,
        List<MatchResult> currentMatches,
        Dictionary<Guid, Opportunity> opportunitiesById,
        bool hasCvRequest,
        bool canRequestCv)
    {
        var insights = new List<MatchInsight>();

        int Count(MatchStatus status, string reason) =>
            activity.Count(a => a.Status == status && a.Reason == reason);

        // Visa/residence first: it's the one where the right answer is "not us".
        var visa = Count(MatchStatus.Rejected, "VisaOrResidence");
        if (visa > 0)
        {
            insights.Add(new($"visa:{visa}",
                "Questions about visas or residence",
                $"{Mention(visa, "of your rejections")} visa or residence. We can't advise on visa or residence questions — " +
                "a licensed immigration lawyer can look at your situation. The German government's Make it in Germany portal " +
                "has general information for everyone.",
                [new("Make it in Germany (official)", "https://www.make-it-in-germany.com/en/visa-residence", true)]));
        }

        var documents = Count(MatchStatus.Rejected, "DocumentsOrRecognition");
        if (documents > 0)
        {
            insights.Add(new($"documents:{documents}",
                "Documents and recognition",
                $"{Mention(documents, "of your rejections")} documents or the recognition of qualifications. Germany's official " +
                "Recognition in Germany portal explains how foreign qualifications are recognised, step by step. " +
                "Uploading your documents here also lets us match you on verified details.",
                [
                    new("Recognition in Germany (official)", "https://www.anerkennung-in-deutschland.de/html/en/index.php", true),
                    new("Upload documents", "/account/documents", false),
                ]));
        }

        var language = MatchPreferenceRanker.LanguageSignals(activity);
        if (language >= PatternMinimum)
        {
            insights.Add(LanguageInsight(user, language, currentMatches, opportunitiesById));
        }

        var applied = activity.Where(a => MatchStatusReasons.IsAfterApplying(a.Status)).ToList();
        var reachedInterview = applied.Any(a => a.Status is MatchStatus.Interview or MatchStatus.Offer);
        var closedWithoutAnswer = applied.Count(a => a.Status is MatchStatus.Rejected or MatchStatus.NoResponse);
        if (applied.Count >= 5 && !reachedInterview && closedWithoutAnswer >= PatternMinimum && !hasCvRequest)
        {
            // Source-attributed, no promise (legal check item 6).
            insights.Add(new($"cv:{applied.Count}",
                "A CV tailored to each application",
                $"You've marked {applied.Count} applications and no interviews yet. Tailoring the CV to each application is common " +
                "advice: in Huntr's job-search data (Q2 2026, mostly US job seekers), applications with a tailored CV were recorded " +
                "with interviews about twice as often as those without. It's no guarantee, but it's worth a try.",
                canRequestCv
                    ? [new("Request a CV on any of your matches below", "#match-list", false)]
                    : [new("See Silver — CV & cover letter help", "/plans/tier-2", false)]));
        }

        var wrongField = Count(MatchStatus.NotInterested, "WrongField");
        if (wrongField >= PatternMinimum)
        {
            insights.Add(new($"field:{wrongField}",
                "Matches in a field you don't want",
                $"You've hidden {wrongField} matches as the wrong field. Your matches come from your background field and, if " +
                "you add them, up to 3 fields you'd like to move into. Keep your background as it is and add the fields you " +
                "actually want under \"Fields you'd like to move into\" on your profile.",
                [new("Edit your profile", "/account", false)]));
        }

        var location = Count(MatchStatus.NotInterested, "WrongLocation");
        if (location >= PatternMinimum && user.RegionFlexibility != RegionFlexibility.MajorCitiesOnly)
        {
            insights.Add(new($"location:{location}",
                "Where you'd like to be",
                $"You've hidden {location} matches because of their location, but your profile says you're open to any region " +
                "or not sure yet. If you'd rather be in a major city, setting that on your profile moves city matches higher " +
                "in your list (it doesn't remove the others).",
                [new("Edit your profile", "/account", false)]));
        }

        return insights.Take(MaxInsights).ToList();
    }

    // Compares the user's own marked level against each current match's
    // published requirement — the same comparison MatchingService makes, so
    // the number agrees with the "below what's typically required" lines on
    // the match cards. Language is a soft factor: it never removes a match,
    // so the tip talks about better fits, never "opening" matches.
    private static MatchInsight LanguageInsight(
        User user, int mentions, List<MatchResult> currentMatches, Dictionary<Guid, Opportunity> opportunitiesById)
    {
        var german = user.VerifiedGermanLevel ?? user.GermanLevel;
        var english = user.VerifiedEnglishLevel ?? user.EnglishLevel;
        var matched = currentMatches
            .Select(m => opportunitiesById.GetValueOrDefault(m.OpportunityId))
            .Where(o => o is not null)
            .Select(o => o!)
            .ToList();
        var germanAbove = matched.Count(o => MatchPreferenceRanker.LanguageAbove(user, o).German);
        var englishAbove = matched.Count(o => MatchPreferenceRanker.LanguageAbove(user, o).English);

        var start = $"Language came up in {mentions} of the matches you hid or were rejected from.";
        string detail;
        if (germanAbove == 0 && englishAbove == 0)
        {
            detail = " None of your current matches list a higher language requirement than your profile shows, so it may be worth " +
                     "checking each programme's own page for language details.";
        }
        else
        {
            var (languageName, count, level) = germanAbove >= englishAbove
                ? ("German", germanAbove, german)
                : ("English", englishAbove, english);
            var levelText = level switch
            {
                null or LanguageLevel.None => "",
                LanguageLevel.C1Plus => " (C1+)",
                { } l => $" ({l})",
            };
            detail = $" {count} of your current matches ask for a higher {languageName} level than your profile shows{levelText}. " +
                     $"Improving your {languageName} — and updating your profile, or uploading a certificate once you have one — " +
                     "makes those better fits.";
        }

        return new($"language:{mentions}", "Language level", start + detail,
            [new("Update your profile", "/account", false), new("Upload a language certificate", "/account/documents", false)]);
    }

    private static string Mention(int count, string what) =>
        count == 1 ? $"One {what} mentioned" : $"{count} {what} mentioned";
}
