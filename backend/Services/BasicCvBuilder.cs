using System.Text.Json;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record BasicCvResult(CvDraftContent? Cv, string? Problem);

// D-A, the free basic CV (docs/product/MVP-Launch-Plan.md §1.2, approved
// 2026-12-07; built 2026-12-09). Maps the user's own profile form straight
// onto CvDraftContent so CvPdfRenderer can draw it: no AI, no human review,
// nothing invented. Only what the user entered (or what was verified from a
// document) appears. The tailored, person-checked CV per application stays
// Silver (CvGenerationService).
public static class BasicCvBuilder
{
    public static BasicCvResult Build(User user, IntakeProfile? intake)
    {
        var fullName = (user.VerifiedFullName ?? user.FullName)?.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
        {
            return new BasicCvResult(null, "Add your full name to your profile first, then download your CV again.");
        }

        var experience = ReadList<IntakeExperienceEntry>(intake?.ExperienceJson)
            .Where(e => !string.IsNullOrWhiteSpace(e.Title) || !string.IsNullOrWhiteSpace(e.Employer))
            .ToList();
        var education = ReadList<IntakeEducationEntry>(intake?.EducationJson)
            .Where(e => !string.IsNullOrWhiteSpace(e.Qualification) || !string.IsNullOrWhiteSpace(e.Institution))
            .ToList();

        if (experience.Count == 0 && education.Count == 0)
        {
            return new BasicCvResult(null,
                "Add at least one education or work experience entry to your profile, save it, then download your CV again.");
        }

        var skills = new List<string>();
        if (!string.IsNullOrWhiteSpace(intake?.TechnicalSkills)) skills.Add(intake.TechnicalSkills.Trim());
        if (intake?.DrivingLicence == true) skills.Add("Driving licence");

        return new BasicCvResult(new CvDraftContent
        {
            FullName = fullName,
            Phone = Clean(intake?.PhoneNumber),
            Address = Clean(intake?.Address),
            DateOfBirth = Clean(intake?.DateOfBirth),
            Summary = Clean(intake?.Summary),
            Experience = experience.Select(e => new CvDraftExperienceEntry
            {
                Title = e.Title.Trim(),
                Employer = JoinNonEmpty(", ", e.Employer, e.Location),
                DateRange = DateRange(e.StartDate, e.EndDate),
                Bullets = e.Bullets.Where(b => !string.IsNullOrWhiteSpace(b)).Select(b => b.Trim()).ToList(),
            }).ToList(),
            Education = education.Select(e => new CvDraftEducationEntry
            {
                Qualification = JoinNonEmpty(" in ", e.Qualification, e.FieldOfStudy)
                    + (string.IsNullOrWhiteSpace(e.Grade) ? "" : $" (grade: {e.Grade.Trim()})"),
                Institution = JoinNonEmpty(", ", e.Institution, e.City),
                DateRange = DateRange(e.StartDate, e.EndDate),
            }).ToList(),
            Skills = skills.Count > 0 ? string.Join("; ", skills) : null,
            Languages = Languages(user),
            Certifications = Clean(intake?.Certifications),
        }, null);
    }

    // Verified levels (from an approved certificate) win over self-reported ones.
    public static string? Languages(User user)
    {
        var parts = new List<string>();
        var german = Label(user.VerifiedGermanLevel ?? user.GermanLevel);
        var english = Label(user.VerifiedEnglishLevel ?? user.EnglishLevel);
        if (german is not null) parts.Add($"German {german}");
        if (english is not null) parts.Add($"English {english}");
        return parts.Count > 0 ? string.Join(", ", parts) : null;
    }

    // Same labels the assessment shows (frontend types/assessment.ts).
    public static string? Label(LanguageLevel? level) => level switch
    {
        null or LanguageLevel.None => null,
        LanguageLevel.C1Plus => "C1+",
        LanguageLevel.Beginner => "(basic)",
        LanguageLevel.Intermediate => "(intermediate)",
        LanguageLevel.Advanced => "(advanced)",
        LanguageLevel.Fluent => "(fluent)",
        _ => level.ToString(),
    };

    // Dates are free text in the form ("Sep 2023"); shown as entered.
    // A start with no end means the entry is current.
    public static string? DateRange(string? start, string? end)
    {
        var s = Clean(start);
        var e = Clean(end);
        if (s is null && e is null) return null;
        if (s is null) return e;
        return $"{s} – {e ?? "today"}";
    }

    private static string JoinNonEmpty(string separator, params string?[] parts) =>
        string.Join(separator, parts.Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p!.Trim()));

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static List<T> ReadList<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<List<T>>(json) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }
}
