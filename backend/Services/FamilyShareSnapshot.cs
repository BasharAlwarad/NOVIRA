using System.Text.RegularExpressions;

namespace Novira.Backend.Services;

// G14: the values a family link shows. Everything is an id, a number or a
// known option, never free text, so a NOVIRA-branded link can't be used to
// publish someone's own words (e.g. a scam message). The frontend re-runs
// its plan, cost and career-outlook code on these values.
public record FamilyShareSnapshot(
    string Path,                          // "ausbildung" | "university"
    string StartMonth,                    // "yyyy-MM"
    string? GermanLevel,                  // a LanguageLevel name, or null
    bool SchoolCertificateOnly,
    string? OccupationField,              // occupation slug, or null
    int Documents,
    int Applications,
    Dictionary<string, decimal>? Entered, // user-entered costs by known id
    string? VerdictKind,                  // "confirmed" | "alternative" | "suggested" | "unclear"
    string? HighlightedPath,              // "university" | "ausbildung" | "employment"
    Dictionary<string, string>? Fit);     // path -> "strong" | "borderline" | "weak"

public static partial class FamilyShareValidator
{
    public static readonly TimeSpan LinkLifetime = TimeSpan.FromDays(90);

    private static readonly HashSet<string> Paths = ["ausbildung", "university"];
    private static readonly HashSet<string> EvaluablePaths = ["ausbildung", "university", "employment"];
    private static readonly HashSet<string> VerdictKinds = ["confirmed", "alternative", "suggested", "unclear"];
    private static readonly HashSet<string> FitLabels = ["strong", "borderline", "weak"];
    // Must match enteredCosts() in frontend/src/lib/my-plan.ts.
    private static readonly HashSet<string> EnteredIds = ["course", "exam", "mfa", "translation", "tls", "insurance", "flight", "rent", "recognition"];
    private const decimal MaxEntered = 100_000m;

    [GeneratedRegex("^[0-9]{4}-(0[1-9]|1[0-2])$")]
    private static partial Regex MonthPattern();

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex SlugPattern();

    // Null when valid; otherwise a message for the user.
    public static string? Validate(FamilyShareSnapshot? s)
    {
        if (s is null) return "Nothing to share.";
        if (!Paths.Contains(s.Path)) return "Unknown path.";
        if (!MonthPattern().IsMatch(s.StartMonth ?? "")) return "The start month isn't valid.";
        var year = int.Parse(s.StartMonth![..4]);
        if (year < 2020 || year > 2100) return "The start month isn't valid.";
        if (s.GermanLevel is not null && !Enum.TryParse<Models.LanguageLevel>(s.GermanLevel, ignoreCase: false, out _))
            return "Unknown German level.";
        if (s.OccupationField is not null && (s.OccupationField.Length > 64 || !SlugPattern().IsMatch(s.OccupationField)))
            return "Unknown field.";
        if (s.Documents is < 0 or > 20 || s.Applications is < 0 or > 20) return "A count is out of range.";
        if (s.Entered is not null)
        {
            if (s.Entered.Count > EnteredIds.Count) return "Too many costs.";
            foreach (var (key, value) in s.Entered)
            {
                if (!EnteredIds.Contains(key)) return "Unknown cost.";
                if (value < 0 || value > MaxEntered) return "A cost is out of range.";
            }
        }
        if (s.VerdictKind is not null && !VerdictKinds.Contains(s.VerdictKind)) return "Unknown result.";
        if (s.HighlightedPath is not null && !EvaluablePaths.Contains(s.HighlightedPath)) return "Unknown result.";
        if (s.Fit is not null)
        {
            if (s.Fit.Count > EvaluablePaths.Count) return "Unknown result.";
            foreach (var (path, fit) in s.Fit)
            {
                if (!EvaluablePaths.Contains(path) || !FitLabels.Contains(fit)) return "Unknown result.";
            }
        }
        return null;
    }
}
