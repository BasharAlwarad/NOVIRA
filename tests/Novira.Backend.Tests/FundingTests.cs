using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// G16 funding finder (2026-12-09).
public class FundingTests
{
    private static ProfileSnapshot Profile(
        DesiredPath? path,
        EducationLevel? education = null,
        WorkExperience? work = null,
        string? field = null) =>
        new(null, null, education, field, work, path, null, null, null, null, null, null, null, null);

    private static List<string> Ids(ProfileSnapshot p) =>
        FundingMatcher.Match(p, FundingCatalog.All).Select(o => o.Id).ToList();

    [Fact]
    public void Catalog_ids_are_unique_and_links_are_https()
    {
        Assert.Equal(FundingCatalog.All.Count, FundingCatalog.All.Select(o => o.Id).Distinct().Count());
        Assert.All(FundingCatalog.All, o => Assert.StartsWith("https://", o.Url));
        Assert.InRange(FundingCatalog.All.Count, 25, 40);
    }

    [Fact]
    public void Field_limits_use_real_occupation_slugs()
    {
        // A typo here would silently hide the option from everyone.
        string[] known = ["electrician", "electronics-technician", "mechatronics-technician", "automotive-mechatronics",
            "industrial-mechanic", "welding", "toolmaking-precision-mechanic", "bricklaying-masonry", "concrete-construction",
            "road-construction", "scaffolding", "roofing", "plastering-drywall", "graphic-media-design", "photography",
            "film-video-editing", "tailoring-fashion-design"];
        Assert.All(FundingCatalog.All.Where(o => o.Fields is not null).SelectMany(o => o.Fields!), f => Assert.Contains(f, known));
    }

    [Fact]
    public void School_leaver_heading_to_university_gets_bachelor_options_only()
    {
        var ids = Ids(Profile(DesiredPath.University, EducationLevel.HighSchool));
        Assert.Contains("daad-summer-courses", ids);
        Assert.Contains("kas", ids);
        Assert.DoesNotContain("daad-epos", ids);
        Assert.DoesNotContain("daad-doctoral", ids);
        Assert.DoesNotContain("thamm-plus", ids);
    }

    [Fact]
    public void Epos_needs_two_years_of_work()
    {
        Assert.DoesNotContain("daad-epos", Ids(Profile(DesiredPath.University, EducationLevel.Bachelors, WorkExperience.LessThanTwoYears)));
        Assert.Contains("daad-epos", Ids(Profile(DesiredPath.University, EducationLevel.Bachelors, WorkExperience.TwoToFiveYears)));
    }

    [Fact]
    public void Masters_graduate_gets_research_grants()
    {
        var ids = Ids(Profile(DesiredPath.University, EducationLevel.Masters));
        Assert.Contains("daad-doctoral", ids);
        Assert.DoesNotContain("deutschlandstipendium", ids); // not for doctorates
    }

    [Fact]
    public void Thamm_plus_only_for_its_trades()
    {
        Assert.Contains("thamm-plus", Ids(Profile(DesiredPath.Ausbildung, field: "electrician")));
        Assert.DoesNotContain("thamm-plus", Ids(Profile(DesiredPath.Ausbildung, field: "nursing")));
        Assert.Contains("bamf-azubi-german", Ids(Profile(DesiredPath.Ausbildung, field: "nursing")));
    }

    [Fact]
    public void Options_without_a_slug_are_never_offered()
    {
        var ids = Ids(Profile(DesiredPath.University, EducationLevel.Bachelors, WorkExperience.MoreThanFiveYears, "civil-engineering"));
        Assert.DoesNotContain("daad-architecture", ids);
        Assert.DoesNotContain("daad-music-performing", ids);
    }

    [Fact]
    public void Options_open_from_egypt_come_first()
    {
        var matched = FundingMatcher.Match(Profile(DesiredPath.University, EducationLevel.Bachelors), FundingCatalog.All);
        var firstAfterArrival = matched.ToList().FindIndex(o => o.FromAbroad != FundingFromAbroad.Yes);
        Assert.True(firstAfterArrival > 0);
        Assert.All(matched.Skip(firstAfterArrival), o => Assert.NotEqual(FundingFromAbroad.Yes, o.FromAbroad));
    }

    [Fact]
    public void Unsure_path_keeps_ausbildung_programmes()
    {
        var ids = Ids(Profile(DesiredPath.Unsure, EducationLevel.HighSchool));
        Assert.Contains("bamf-azubi-german", ids);
        Assert.Contains("daad-summer-courses", ids);
    }

    [Fact]
    public void No_reminder_for_a_religion_tied_option()
    {
        var avicenna = FundingCatalog.Find("avicenna-international")! with { Deadlines = [new DateOnly(2027, 1, 1)] };
        Assert.False(FundingCatalog.CanRemind(avicenna, new DateOnly(2026, 12, 9)));
        Assert.True(FundingCatalog.CanRemind(FundingCatalog.Find("kas")!, new DateOnly(2026, 12, 9)));
    }

    [Fact]
    public void Next_deadline_skips_passed_dates()
    {
        var boell = FundingCatalog.Find("boell")!;
        Assert.Equal(new DateOnly(2027, 3, 1), FundingCatalog.NextDeadline(boell, new DateOnly(2026, 12, 9)));
        Assert.Equal(new DateOnly(2027, 9, 1), FundingCatalog.NextDeadline(boell, new DateOnly(2027, 3, 2)));
        Assert.Null(FundingCatalog.NextDeadline(boell, new DateOnly(2027, 9, 2)));
    }
}
