using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Hubs;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record IntakeProfileResponse(
    Guid Id,
    string? PhoneNumber,
    string? Address,
    bool HasPhoto,
    string? DateOfBirth,
    string? Summary,
    List<IntakeExperienceEntry> Experience,
    List<IntakeEducationEntry> Education,
    string? TechnicalSkills,
    bool DrivingLicence,
    string? Certifications,
    string? Hobbies,
    IntakeStatus Status,
    DateTime? UpdatedAt,
    DateTime? SummaryGeneratedAt,
    DateTime? SubmittedAt,
    DateTime? ReviewedAt);

// A one-time starter suggestion for a blank form, built only from data this
// app already trusts (Verified* fields, or an Approved document's own
// extraction) — never from anything still PendingReview. Only ever returned
// when no IntakeProfile row exists yet; once one exists, saved answers are
// the only source of truth and this is never recomputed over top of them.
public record IntakePrefillResponse(
    string? FullName,
    string? DateOfBirth,
    string? Nationality,
    EducationLevel? HighestEducation,
    string? FieldOfStudy,
    // Read live off the user's own Approved EducationCertificate document
    // (UserDocument.AiExtractedDataJson's IssuerOrInstitution), not a
    // promoted User column — see docs/engineering/architecture/README.md's intake-form design note
    // for why this one field is deliberately not a new VerifiedInstitutionName.
    string? InstitutionName,
    LanguageLevel? GermanLevel,
    LanguageLevel? EnglishLevel,
    bool HasCertifiedLanguageProof);

// CanGenerateSummary/CannotGenerateSummaryReason are computed server-side
// (see EvaluateSummaryGateAsync) and sent unconditionally — not nested
// under Profile, since the gate (tier + approved-document count) applies
// even before an IntakeProfile row exists at all. Lets the frontend render
// the right disabled/enabled state and explanatory message without
// re-deriving the gate logic itself.
public record IntakeGetResponse(
    IntakeProfileResponse? Profile,
    IntakePrefillResponse? Prefill,
    bool CanGenerateSummary,
    string? CannotGenerateSummaryReason);

public record GenerateSummaryResponse(string Summary, IntakeProfileResponse Profile);

public record SaveIntakeRequest(
    string? PhoneNumber,
    string? Address,
    string? DateOfBirth,
    string? Summary,
    List<IntakeExperienceEntry> Experience,
    List<IntakeEducationEntry> Education,
    string? TechnicalSkills,
    bool DrivingLicence,
    string? Certifications,
    string? Hobbies,
    // D-A (2026-12-09): the account name, saved to User.FullName (null = leave
    // unchanged, "" = clear). Nowhere else in the app sets it.
    string? FullName = null);

// The Tier 2 CV-generation intake form's backend (docs/engineering/architecture/README.md's "Tier 2
// services" section, step 1). Session-authenticated like /documents and
// /account. Filling the form in (GET/PUT below) stays deliberately NOT
// tier-gated — same "free to contribute, paid to act on" shape as document
// upload, so the content is already there whenever someone upgrades.
// Submitting it for an actual human review (POST /submit) is a different,
// labor-cost action, not just data entry — gated to Tier2+ 2026-11-29
// (founder's own call: Silver/Tier2's marketing already prices "CV &
// cover letter per application" as a paid deliverable, and an unbounded
// free-tier human-review queue doesn't scale past a handful of users, let
// alone thousands). Same gating shape `CvRequestsEndpoints.cs`'s "request a
// CV for this match" action already uses.
public static class IntakeEndpoints
{
    private const long MaxPhotoSizeBytes = 5 * 1024 * 1024; // 5 MB
    private static readonly HashSet<string> AllowedPhotoContentTypes = ["image/jpeg", "image/png"];

    private const int MaxTextFieldLength = 4000;
    private const int MaxEntriesPerSection = 20;
    private const int MaxBulletsPerEntry = 15;
    private const int MaxBulletLength = 500;

    public static void MapIntakeEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/intake").AddEndpointFilter<SessionAuthFilter>();

        group.MapGet("/", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);
            var (canGenerate, reason) = await EvaluateSummaryGateAsync(user, profile, db);

            if (profile is not null)
            {
                return Results.Ok(new IntakeGetResponse(ToResponse(profile), null, canGenerate, reason));
            }

            var prefill = await BuildPrefillAsync(user, db);
            return Results.Ok(new IntakeGetResponse(null, prefill, canGenerate, reason));
        });

        group.MapPut("/", async (SaveIntakeRequest request, HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            if (!IsWithinSizeLimits(request, out var sizeError))
            {
                return Results.BadRequest(new { message = sizeError });
            }

            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);
            if (profile is null)
            {
                profile = new IntakeProfile { UserId = user.Id };
                db.IntakeProfiles.Add(profile);
            }

            profile.PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim();
            profile.Address = string.IsNullOrWhiteSpace(request.Address) ? null : request.Address.Trim();
            profile.DateOfBirth = string.IsNullOrWhiteSpace(request.DateOfBirth) ? null : request.DateOfBirth.Trim();
            profile.Summary = string.IsNullOrWhiteSpace(request.Summary) ? null : request.Summary.Trim();
            profile.ExperienceJson = JsonSerializer.Serialize(request.Experience);
            profile.EducationJson = JsonSerializer.Serialize(request.Education);
            profile.TechnicalSkills = string.IsNullOrWhiteSpace(request.TechnicalSkills) ? null : request.TechnicalSkills.Trim();
            profile.DrivingLicence = request.DrivingLicence;
            profile.Certifications = string.IsNullOrWhiteSpace(request.Certifications) ? null : request.Certifications.Trim();
            profile.Hobbies = string.IsNullOrWhiteSpace(request.Hobbies) ? null : request.Hobbies.Trim();
            if (request.FullName is not null)
            {
                user.FullName = string.IsNullOrWhiteSpace(request.FullName) ? null : request.FullName.Trim();
            }

            // A Submitted profile that's edited again drops back to
            // InProgress — an edit after submitting means the case isn't
            // actually in its "ready for review" state anymore. NotStarted
            // -> InProgress on the very first save either way.
            if (profile.Status is IntakeStatus.NotStarted or IntakeStatus.Submitted)
            {
                profile.Status = IntakeStatus.InProgress;
            }
            profile.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync();

            return Results.Ok(ToResponse(profile));
        });

        // A distinct explicit action, not just "the last save" — gives the
        // admin side a real, visible signal of "waiting on us" vs. "still
        // being filled in," per docs/engineering/architecture/README.md's case-status reasoning.
        // Tier2+-gated (2026-11-29, see this file's own top comment) — the
        // only one of the three /intake actions that is.
        group.MapPost("/submit", async (HttpContext httpContext, AppDbContext db, IHubContext<MessagesHub> hub) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
            var effectiveTier = EffectiveTierCalculator.Compute(purchases);
            if (effectiveTier is not (EffectiveTier.Tier2 or EffectiveTier.Tier3))
            {
                return Results.Json(
                    new { message = "Submitting your CV for a human review needs Tier 2 or above." },
                    statusCode: StatusCodes.Status403Forbidden);
            }

            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);
            if (profile is null)
            {
                return Results.BadRequest(new { message = "Fill in your details before submitting." });
            }

            var wasAlreadySubmitted = profile.Status == IntakeStatus.Submitted;
            profile.Status = IntakeStatus.Submitted;
            profile.UpdatedAt = DateTime.UtcNow;
            if (!wasAlreadySubmitted)
            {
                // A new submission waits for the founder again (see
                // IntakeProfile.SubmittedAt).
                profile.SubmittedAt = profile.UpdatedAt;
                profile.ReviewedAt = null;
            }
            await db.SaveChangesAsync();

            // docs/engineering/studies/Automated-Messages-Study.md G1 — acknowledge once per
            // submission, not on every re-click while already Submitted.
            if (!wasAlreadySubmitted)
            {
                await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.IntakeSubmitted());
            }

            return Results.Ok(ToResponse(profile));
        });

        // The "AI summary" draft button on /account (built 2026-11-29,
        // founder's own ask). Tier2+-gated like /submit above, plus two
        // more gates unique to this action: at least 2 Approved documents
        // (so the draft is grounded in human-verified facts, not whatever a
        // user happened to upload — same trust boundary as Verified* data
        // generally), and "one generation per genuine change" (see
        // EvaluateSummaryGateAsync) rather than a flat usage cap. The
        // generated text is returned for the frontend to pre-fill into the
        // Summary textarea — never written to the profile's Summary field
        // directly, so the user can still freely edit or discard it before
        // the normal PUT /intake save.
        group.MapPost("/generate-summary", async (
            HttpContext httpContext, AppDbContext db, ProfileSummaryGenerationService generation) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);

            var (canGenerate, reason) = await EvaluateSummaryGateAsync(user, profile, db);
            if (!canGenerate)
            {
                return Results.Json(new { message = reason }, statusCode: StatusCodes.Status403Forbidden);
            }

            if (profile is null)
            {
                profile = new IntakeProfile { UserId = user.Id };
                db.IntakeProfiles.Add(profile);
            }

            var promptText = BuildSummaryPrompt(user, profile);
            var outcome = await generation.GenerateAsync(promptText);

            if (outcome.Result is null)
            {
                return Results.Json(
                    new { message = outcome.Error ?? "Generation failed — try again." },
                    statusCode: StatusCodes.Status502BadGateway);
            }

            // Set the moment generation succeeds, not when/if the user
            // later saves the result — see the field's own comment on why.
            profile.SummaryGeneratedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            return Results.Ok(new GenerateSummaryResponse(outcome.Result.Summary, ToResponse(profile)));
        });

        group.MapPost("/photo", async (
            HttpContext httpContext,
            AppDbContext db,
            AzureBlobStorageService storage) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;

            if (!httpContext.Request.HasFormContentType)
            {
                return Results.BadRequest(new { message = "Expected multipart/form-data." });
            }

            var form = await httpContext.Request.ReadFormAsync();
            var file = form.Files["file"];

            if (file is null || file.Length == 0)
            {
                return Results.BadRequest(new { message = "No file uploaded." });
            }
            if (file.Length > MaxPhotoSizeBytes)
            {
                return Results.BadRequest(new { message = "Photo is too large (max 5MB)." });
            }
            if (!AllowedPhotoContentTypes.Contains(file.ContentType))
            {
                return Results.BadRequest(new { message = "Only JPEG and PNG photos are supported." });
            }

            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);
            if (profile is null)
            {
                profile = new IntakeProfile { UserId = user.Id };
                db.IntakeProfiles.Add(profile);
            }

            using (var uploadStream = file.OpenReadStream())
            {
                profile.PhotoBlobName = await storage.UploadIntakePhotoAsync(user.Id, file.ContentType, uploadStream);
            }
            profile.PhotoContentType = file.ContentType;
            profile.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync();

            return Results.Ok(ToResponse(profile));
        })
        .AddEndpointFilter<UploadRateLimitFilter>();

        group.MapGet("/photo", async (HttpContext httpContext, AppDbContext db, AzureBlobStorageService storage) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);

            if (profile?.PhotoBlobName is null)
            {
                // 204, not 404 — having no photo yet is the expected steady
                // state for most users, not an error condition. A 404 here
                // was semantically defensible but logged as a red error in
                // every browser's console/network panel on every page load
                // that checks for a photo, purely cosmetic noise with no
                // functional difference (the frontend already treated it as
                // "no photo" either way).
                return Results.NoContent();
            }

            var sasUri = storage.GenerateReadSasUri(profile.PhotoBlobName);
            return Results.Ok(new { url = sasUri.AbsoluteUri });
        });

        // D-A free basic CV (2026-12-09): any signed-in user, no tier check.
        // Built fresh from the saved profile on every download (nothing
        // stored), through the same template as the Silver CVs.
        group.MapGet("/cv-pdf", async (HttpContext httpContext, AppDbContext db, AzureBlobStorageService storage) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);

            var (cv, problem) = BasicCvBuilder.Build(user, profile);
            if (cv is null)
            {
                return Results.Json(new { message = problem }, statusCode: StatusCodes.Status400BadRequest);
            }

            byte[]? photoBytes = null;
            if (profile?.PhotoBlobName is not null)
            {
                try
                {
                    photoBytes = await storage.DownloadAsync(profile.PhotoBlobName);
                }
                catch (Exception)
                {
                    // A missing photo blob shouldn't block the CV (same as the admin PDF preview).
                }
            }

            return Results.File(CvPdfRenderer.RenderCv(cv, photoBytes), "application/pdf", "CV.pdf");
        })
        .AddEndpointFilter<CvDownloadRateLimitFilter>();

        group.MapDelete("/photo", async (HttpContext httpContext, AppDbContext db, AzureBlobStorageService storage) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var profile = await db.IntakeProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id);

            if (profile?.PhotoBlobName is not null)
            {
                await storage.DeleteBlobIfExistsAsync(profile.PhotoBlobName);
                profile.PhotoBlobName = null;
                profile.PhotoContentType = null;
                profile.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync();
            }

            return Results.NoContent();
        });
    }

    private static async Task<IntakePrefillResponse?> BuildPrefillAsync(User user, AppDbContext db)
    {
        string? institutionName = null;

        var approvedEducationDoc = await db.UserDocuments
            .Where(d => d.UserId == user.Id
                && d.DocumentType == DocumentType.EducationCertificate
                && d.ReviewStatus == DocumentReviewStatus.Approved)
            .OrderByDescending(d => d.UploadedAt)
            .FirstOrDefaultAsync();

        if (approvedEducationDoc is not null && !string.IsNullOrWhiteSpace(approvedEducationDoc.AiExtractedDataJson))
        {
            using var extractedJson = JsonDocument.Parse(approvedEducationDoc.AiExtractedDataJson);
            if (extractedJson.RootElement.TryGetProperty("IssuerOrInstitution", out var institutionProp)
                && institutionProp.GetString() is { Length: > 0 } institutionValue)
            {
                institutionName = institutionValue;
            }
        }

        var prefill = new IntakePrefillResponse(
            user.VerifiedFullName,
            user.VerifiedDateOfBirth,
            user.VerifiedNationality,
            user.VerifiedHighestEducation,
            user.VerifiedFieldOfStudy,
            institutionName,
            user.VerifiedGermanLevel,
            user.VerifiedEnglishLevel,
            user.VerifiedHasCertifiedLanguageProof);

        var hasAnyValue = prefill.FullName is not null || prefill.DateOfBirth is not null
            || prefill.Nationality is not null || prefill.HighestEducation is not null
            || prefill.FieldOfStudy is not null || prefill.InstitutionName is not null
            || prefill.GermanLevel is not null || prefill.EnglishLevel is not null
            || prefill.HasCertifiedLanguageProof;

        return hasAnyValue ? prefill : null;
    }

    // Public — reused by DocumentsAdminEndpoints.cs so the admin user-detail
    // view can show the same shape instead of a second, drifting copy.
    public static IntakeProfileResponse ToResponse(IntakeProfile p) => new(
        p.Id, p.PhoneNumber, p.Address, p.PhotoBlobName is not null, p.DateOfBirth, p.Summary,
        JsonSerializer.Deserialize<List<IntakeExperienceEntry>>(p.ExperienceJson) ?? [],
        JsonSerializer.Deserialize<List<IntakeEducationEntry>>(p.EducationJson) ?? [],
        p.TechnicalSkills, p.DrivingLicence, p.Certifications, p.Hobbies, p.Status, p.UpdatedAt,
        p.SummaryGeneratedAt, p.SubmittedAt, p.ReviewedAt);

    private const int MinApprovedDocumentsForSummary = 2;

    // Three independent gates, checked in a fixed order so the message the
    // user sees always names the FIRST real blocker, not a confusing
    // combination: tier, then approved-document count, then freshness.
    // Shared by GET /intake (informational — drives the button's disabled
    // state) and POST /intake/generate-summary (authoritative — re-checked
    // there since a client-side gate is never trusted to be the real one).
    private static async Task<(bool CanGenerate, string? Reason)> EvaluateSummaryGateAsync(
        User user, IntakeProfile? profile, AppDbContext db)
    {
        var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
        var effectiveTier = EffectiveTierCalculator.Compute(purchases);
        if (effectiveTier is not (EffectiveTier.Tier2 or EffectiveTier.Tier3))
        {
            return (false, "Generating an AI summary needs Tier 2 or above.");
        }

        var approvedDocumentCount = await db.UserDocuments
            .CountAsync(d => d.UserId == user.Id && d.ReviewStatus == DocumentReviewStatus.Approved);
        if (approvedDocumentCount < MinApprovedDocumentsForSummary)
        {
            return (false, "Upload at least two approved documents (for example a passport and an education or language certificate) to generate an accurate summary.");
        }

        // "One generation per genuine change," not a flat usage cap
        // (founder's own ask) — allowed again only once something that
        // would actually change the output has changed since the last
        // successful generation: a profile edit, a newly Approved document
        // (RecomputeVerifiedData bumps VerifiedDataUpdatedAt), or a manual
        // CV-form save. A resave that changes nothing doesn't bump
        // IntakeProfile.UpdatedAt in the first place, so this can't be
        // bypassed by just re-clicking Save with no real edit.
        if (profile?.SummaryGeneratedAt is { } generatedAt)
        {
            var latestRelevantChange = new[] { user.ProfileUpdatedAt, user.VerifiedDataUpdatedAt, profile.UpdatedAt }
                .Where(t => t is not null)
                .Select(t => t!.Value)
                .DefaultIfEmpty(DateTime.MinValue)
                .Max();

            if (generatedAt >= latestRelevantChange)
            {
                return (false, "You've already generated a summary for your current profile — update your profile or CV details, or get a new document approved, then try again.");
            }
        }

        return (true, null);
    }

    // Deliberately NOT tailored to one opportunity (unlike CvRequestsAdminEndpoints'
    // BuildPrompt) — this is the account-level base summary, later
    // customized per-application by the real CV-generation pipeline. Draws
    // only from data this app already trusts: Verified* fields (preferred
    // over self-reported when present, same precedence as everywhere else
    // Verified* data is used) and whatever the user has already typed into
    // the CV form — never re-reads raw document AI-extraction directly,
    // since Verified*/the CV form already resolve that once, correctly.
    private static string BuildSummaryPrompt(User user, IntakeProfile profile)
    {
        var sb = new System.Text.StringBuilder();
        sb.AppendLine("You are drafting a short professional CV summary paragraph for NOVIRA, a platform helping people from the Middle East/North Africa region find study/Ausbildung/employment pathways to Germany.");
        sb.AppendLine();
        sb.AppendLine("CRITICAL: never invent work history, dates, qualifications, or any fact not actually given below. If information is thin, write a brief, honest summary rather than fabricating detail — a CV with a false claim is a real, serious problem for a real person's real application.");
        sb.AppendLine();
        sb.AppendLine("Candidate's information:");

        var fullName = user.VerifiedFullName ?? user.FullName;
        if (!string.IsNullOrWhiteSpace(fullName)) sb.AppendLine($"Name: {fullName}");
        if (!string.IsNullOrWhiteSpace(user.Country)) sb.AppendLine($"From: {user.Country}");

        var highestEducation = user.VerifiedHighestEducation ?? user.HighestEducation;
        if (highestEducation is not null) sb.AppendLine($"Highest education: {highestEducation}");
        if (!string.IsNullOrWhiteSpace(user.VerifiedFieldOfStudy)) sb.AppendLine($"Field of study: {user.VerifiedFieldOfStudy}");

        var occupationField = user.VerifiedOccupationField ?? user.OccupationField;
        if (!string.IsNullOrWhiteSpace(occupationField)) sb.AppendLine($"Occupation field: {occupationField}");
        if (user.WorkExperience is not null) sb.AppendLine($"Work experience level: {user.WorkExperience}");
        if (user.DesiredPath is not null) sb.AppendLine($"Pathway to Germany they're pursuing: {user.DesiredPath}");

        var germanLevel = user.VerifiedGermanLevel ?? user.GermanLevel;
        if (germanLevel is not null) sb.AppendLine($"German level: {germanLevel}");
        var englishLevel = user.VerifiedEnglishLevel ?? user.EnglishLevel;
        if (englishLevel is not null) sb.AppendLine($"English level: {englishLevel}");
        if (user.VerifiedHasCertifiedLanguageProof) sb.AppendLine("Has a certified language proof document.");

        if (!string.IsNullOrWhiteSpace(profile.TechnicalSkills)) sb.AppendLine($"Technical/software skills: {profile.TechnicalSkills}");
        if (!string.IsNullOrWhiteSpace(profile.Certifications)) sb.AppendLine($"Certifications: {profile.Certifications}");

        var experience = SafeDeserialize<List<IntakeExperienceEntry>>(profile.ExperienceJson) ?? [];
        if (experience.Count > 0)
        {
            sb.AppendLine("Experience:");
            foreach (var entry in experience)
            {
                sb.AppendLine($"- {entry.Title} at {entry.Employer} ({entry.StartDate ?? "?"} - {entry.EndDate ?? "present"})");
            }
        }

        var education = SafeDeserialize<List<IntakeEducationEntry>>(profile.EducationJson) ?? [];
        if (education.Count > 0)
        {
            sb.AppendLine("Education:");
            foreach (var entry in education)
            {
                sb.AppendLine($"- {entry.Qualification}, {entry.Institution} ({entry.StartDate ?? "?"} - {entry.EndDate ?? "present"})");
            }
        }

        sb.AppendLine();
        sb.AppendLine("Write a 2-4 sentence professional CV summary paragraph in the standard implied-first-person CV style (e.g. \"Motivated nursing graduate with two years of clinical experience seeking Ausbildung opportunities in Germany...\"). Do not address a specific employer or opportunity — this is a general summary, not a cover letter.");

        return sb.ToString();
    }

    private static T? SafeDeserialize<T>(string? json) =>
        string.IsNullOrWhiteSpace(json) ? default : JsonSerializer.Deserialize<T>(json);

    // Coarse caps, same spirit as DocumentsEndpoints.cs's IsWithinSizeLimits
    // — this is a signed-in, non-anonymous surface, not attacker-facing
    // input, but still capped so nobody can push megabytes of text into a
    // jsonb column by mistake or otherwise.
    private static bool IsWithinSizeLimits(SaveIntakeRequest request, out string? error)
    {
        error = null;

        if ((request.FullName?.Length ?? 0) > 200) { error = "Name is too long."; return false; }
        if ((request.PhoneNumber?.Length ?? 0) > 100) { error = "Phone number is too long."; return false; }
        if ((request.Address?.Length ?? 0) > 300) { error = "Address is too long."; return false; }
        if ((request.DateOfBirth?.Length ?? 0) > 50) { error = "Date of birth is too long."; return false; }
        if ((request.Summary?.Length ?? 0) > MaxTextFieldLength) { error = "Summary is too long."; return false; }
        if ((request.TechnicalSkills?.Length ?? 0) > MaxTextFieldLength) { error = "Skills list is too long."; return false; }
        if ((request.Certifications?.Length ?? 0) > MaxTextFieldLength) { error = "Certifications are too long."; return false; }
        if ((request.Hobbies?.Length ?? 0) > MaxTextFieldLength) { error = "Hobbies are too long."; return false; }

        if (request.Experience.Count > MaxEntriesPerSection || request.Education.Count > MaxEntriesPerSection)
        {
            error = $"No more than {MaxEntriesPerSection} entries allowed per section.";
            return false;
        }

        foreach (var entry in request.Experience)
        {
            if (entry.Bullets.Count > MaxBulletsPerEntry || entry.Bullets.Any(b => b.Length > MaxBulletLength))
            {
                error = "One of your experience entries has too many or too-long bullet points.";
                return false;
            }
        }

        return true;
    }
}
