using System.Text.RegularExpressions;

namespace Novira.Backend.Services;

// Some employers title their Bundesagentur ad only "Azubi 2027" or
// "Ausbildung 2027 - Praktikum möglich", which tells a user nothing about the
// trade (found 2026-12-22, 7 approved listings). When the ad title is only
// such generic words, the title is built from the listing's own occupation
// (hauptberuf), e.g. "Ausbildung 2027: Koch/Köchin". Nothing is invented: the
// year comes from the ad title, the trade from the API. Any other title is
// kept as the employer wrote it.
public static partial class ListingTitle
{
    // Words that say "this is a training place" but not which one.
    [GeneratedRegex(
        @"\b(azubis?|auszubildende[rn]?|ausbildung(splatz|sstelle|sbeginn)?|lehrstelle|duales?|praktikum|m[öo]glich|start|ab|zum|zur|f[üu]r|20\d\d)\b|\(?[mwd]\s*/\s*[mwd]\s*/\s*[mwd]\)?|[^\p{L}\p{N}]+",
        RegexOptions.IgnoreCase)]
    private static partial Regex GenericParts();

    [GeneratedRegex(@"\b20\d\d\b")]
    private static partial Regex Year();

    public static bool IsVague(string? adTitle) =>
        string.IsNullOrWhiteSpace(adTitle) || GenericParts().Replace(adTitle, "").Trim().Length == 0;

    public static string Build(string? adTitle, string? hauptberuf)
    {
        var occupation = hauptberuf?.Trim();
        if (!IsVague(adTitle) || string.IsNullOrEmpty(occupation))
        {
            return string.IsNullOrWhiteSpace(adTitle) ? "Ausbildung position" : adTitle.Trim();
        }

        var year = adTitle is null ? null : Year().Match(adTitle) is { Success: true } m ? m.Value : null;
        return year is null ? $"Ausbildung: {occupation}" : $"Ausbildung {year}: {occupation}";
    }
}
