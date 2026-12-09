using Novira.Backend.Models;

namespace Novira.Backend.Services;

// G16: which catalog entries may fit a profile. Only structural checks the
// options themselves state (path, the next education level, minimum work
// experience, a field limit). German level is shown on each option, not used
// to hide it: someone at A2 today may reach B2 before a deadline. The page
// always says "may fit, check the official criteria", never "you qualify".
// Never uses anything beyond the assessment profile (no religion etc.).
public static class FundingMatcher
{
    public static IReadOnlyList<FundingOption> Match(ProfileSnapshot profile, IEnumerable<FundingOption> options)
    {
        var paths = PathsFor(profile.DesiredPath, profile.HighestEducation);
        var level = NextLevel(profile.HighestEducation, profile.DesiredPath);

        return options
            .Where(o => paths.Contains(o.Path))
            // Unsure about the path: Ausbildung programmes stay in alongside
            // the study options for the next level.
            .Where(o => level is null
                || o.Levels.Contains(level.Value)
                || (o.Path == FundingPath.Ausbildung && profile.DesiredPath is null or DesiredPath.Unsure))
            .Where(o => o.MinWorkYears is null || WorkYearsAtLeast(profile.WorkExperience) >= o.MinWorkYears)
            .Where(o => o.Fields is null || (profile.OccupationField is { } f && o.Fields.Contains(f)))
            // Options you can apply for from Egypt first, the catalog order otherwise.
            .OrderBy(o => o.FromAbroad == FundingFromAbroad.Yes ? 0 : 1)
            .ToList();
    }

    internal static HashSet<FundingPath> PathsFor(DesiredPath? desired, EducationLevel? education) => desired switch
    {
        DesiredPath.University => education is EducationLevel.Masters or EducationLevel.Doctorate
            ? [FundingPath.Study, FundingPath.Research]
            : [FundingPath.Study],
        DesiredPath.Ausbildung or DesiredPath.Employment => [FundingPath.Ausbildung],
        _ => [FundingPath.Study, FundingPath.Research, FundingPath.Ausbildung],
    };

    // The level someone would apply for next, from their highest education.
    internal static FundingLevel? NextLevel(EducationLevel? education, DesiredPath? desired)
    {
        if (desired is DesiredPath.Ausbildung) return FundingLevel.Ausbildung;
        if (desired is DesiredPath.Employment) return FundingLevel.SkilledWork;
        return education switch
        {
            EducationLevel.HighSchool or EducationLevel.TechnicalDiploma => FundingLevel.Bachelor,
            EducationLevel.Bachelors => FundingLevel.Master,
            EducationLevel.Masters or EducationLevel.Doctorate => FundingLevel.PhD,
            _ => null,
        };
    }

    // Lower bound of each answer band, in years.
    internal static int WorkYearsAtLeast(WorkExperience? experience) => experience switch
    {
        WorkExperience.TwoToFiveYears => 2,
        WorkExperience.MoreThanFiveYears => 5,
        _ => 0,
    };
}
