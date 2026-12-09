using System.Text.Json;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// D-A free basic CV (2026-12-09): the profile form maps straight onto the
// CV template, nothing invented, nothing guessed.
public class BasicCvBuilderTests
{
    private static User NewUser(string? name = "Amira Hassan") =>
        new() { Email = "test@example.test", FullName = name };

    private static IntakeProfile NewIntake(Guid userId, object[]? experience = null, object[]? education = null) => new()
    {
        UserId = userId,
        ExperienceJson = JsonSerializer.Serialize(experience ?? Array.Empty<object>()),
        EducationJson = JsonSerializer.Serialize(education ?? Array.Empty<object>()),
    };

    private static readonly IntakeEducationEntry School = new()
    {
        Institution = "Cairo Technical School",
        Qualification = "Technical Diploma",
        FieldOfStudy = "Electrical engineering",
        City = "Cairo",
        StartDate = "2019",
        EndDate = "2022",
        Grade = "85%",
    };

    [Fact]
    public void No_name_is_refused_with_a_message()
    {
        var user = NewUser(name: null);
        var result = BasicCvBuilder.Build(user, NewIntake(user.Id, education: [School]));
        Assert.Null(result.Cv);
        Assert.Contains("full name", result.Problem);
    }

    [Fact]
    public void No_education_or_experience_is_refused_with_a_message()
    {
        var user = NewUser();
        Assert.Null(BasicCvBuilder.Build(user, null).Cv);
        var result = BasicCvBuilder.Build(user, NewIntake(user.Id));
        Assert.Null(result.Cv);
        Assert.Contains("education or work experience", result.Problem);
    }

    [Fact]
    public void Verified_name_and_levels_win_over_self_reported()
    {
        var user = NewUser();
        user.VerifiedFullName = "Amira M. Hassan";
        user.GermanLevel = LanguageLevel.A2;
        user.VerifiedGermanLevel = LanguageLevel.B1;
        user.EnglishLevel = LanguageLevel.Intermediate;

        var cv = BasicCvBuilder.Build(user, NewIntake(user.Id, education: [School])).Cv!;

        Assert.Equal("Amira M. Hassan", cv.FullName);
        Assert.Equal("German B1, English (intermediate)", cv.Languages);
    }

    [Fact]
    public void Entries_map_as_entered_and_empty_fields_stay_null()
    {
        var user = NewUser();
        var intake = NewIntake(user.Id,
            experience: [new IntakeExperienceEntry
            {
                Title = "Electrician assistant",
                Employer = "Nile Power",
                Location = "Giza",
                StartDate = "Sep 2023",
                Bullets = ["Wired control cabinets", "  "],
            }],
            education: [School]);
        intake.DrivingLicence = true;

        var cv = BasicCvBuilder.Build(user, intake).Cv!;

        var job = Assert.Single(cv.Experience);
        Assert.Equal("Nile Power, Giza", job.Employer);
        Assert.Equal("Sep 2023 – today", job.DateRange);
        Assert.Equal(["Wired control cabinets"], job.Bullets);

        var school = Assert.Single(cv.Education);
        Assert.Equal("Technical Diploma in Electrical engineering (grade: 85%)", school.Qualification);
        Assert.Equal("Cairo Technical School, Cairo", school.Institution);
        Assert.Equal("2019 – 2022", school.DateRange);

        Assert.Equal("Driving licence", cv.Skills);
        Assert.Null(cv.Phone);
        Assert.Null(cv.Summary);
        Assert.Null(cv.Languages);
    }

    [Theory]
    [InlineData(null, null, null)]
    [InlineData(null, "2022", "2022")]
    [InlineData("2019", "2022", "2019 – 2022")]
    [InlineData(" 2019 ", "", "2019 – today")]
    public void Date_ranges(string? start, string? end, string? expected) =>
        Assert.Equal(expected, BasicCvBuilder.DateRange(start, end));

    [Fact]
    public void Renders_a_real_pdf()
    {
        QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;
        var user = NewUser();
        var cv = BasicCvBuilder.Build(user, NewIntake(user.Id, education: [School])).Cv!;
        var bytes = CvPdfRenderer.RenderCv(cv, null);
        Assert.Equal("%PDF", System.Text.Encoding.ASCII.GetString(bytes, 0, 4));
    }
}
