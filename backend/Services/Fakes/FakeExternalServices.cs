using System.Collections.Concurrent;
using System.Text.Json;
using Novira.Backend.Models;

namespace Novira.Backend.Services.Fakes;

// Stand-ins for the outside services (MVP plan §1.5, testing track stage 1,
// 2026-12-10). Registered only when TestingMode.UseFakes(...) is true:
// Development + NOVIRA_TEST_DB=1 (local database) + Testing:FakeExternalServices.
// None of them makes a network call or costs money. Generated text carries a
// "[test]" marker so it can never be mistaken for real output.

// Sent mail stays in memory (newest last). Sign-in codes still reach tests
// through DevMagicLinkStore, exactly as on a normal dev backend.
public class FakeEmailSender(FakeEmailOutbox outbox) : IEmailSender
{
    public Task<bool> SendAsync(string toEmail, string subject, string html) =>
        SendAsync(toEmail, subject, html, new Dictionary<string, string>());

    public Task<bool> SendAsync(string toEmail, string subject, string html, IReadOnlyDictionary<string, string> headers)
    {
        outbox.Add(new FakeEmail(toEmail, subject, html, DateTime.UtcNow, new Dictionary<string, string>(headers)));
        return Task.FromResult(true);
    }
}

public record FakeEmail(string To, string Subject, string Html, DateTime SentAt, Dictionary<string, string>? Headers = null);

public class FakeEmailOutbox
{
    private const int MaxEntries = 200;
    private readonly ConcurrentQueue<FakeEmail> _mails = new();

    public void Add(FakeEmail mail)
    {
        _mails.Enqueue(mail);
        while (_mails.Count > MaxEntries && _mails.TryDequeue(out _)) { }
    }

    public IReadOnlyList<FakeEmail> For(string email) =>
        _mails.Where(m => string.Equals(m.To, email, StringComparison.OrdinalIgnoreCase)).ToList();
}

// Files in memory. Read links point at the dev-only GET /dev/fake-storage/…
// route (FakeServicesEndpoints.cs) instead of a signed Azure URL.
public class FakeDocumentStorage(IConfiguration configuration) : IDocumentStorage
{
    private static readonly ConcurrentDictionary<string, (byte[] Bytes, string ContentType)> Files = new();

    public static bool TryGet(string blobName, out (byte[] Bytes, string ContentType) file) =>
        Files.TryGetValue(blobName, out file);

    private static async Task<string> SaveAsync(string blobName, string contentType, Stream content, CancellationToken ct)
    {
        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer, ct);
        Files[blobName] = (buffer.ToArray(), contentType);
        return blobName;
    }

    public Task<string> UploadAsync(Guid userId, Guid documentId, string originalFileName, string contentType, Stream content, CancellationToken cancellationToken = default) =>
        SaveAsync($"{userId}/{documentId}{Path.GetExtension(originalFileName)}", contentType, content, cancellationToken);

    public Task<string> UploadIntakePhotoAsync(Guid userId, string contentType, Stream content, CancellationToken cancellationToken = default) =>
        SaveAsync($"{userId}/intake-photo", contentType, content, cancellationToken);

    public Task<string> UploadCvDeliverableAsync(Guid userId, string fileName, string contentType, Stream content, CancellationToken cancellationToken = default)
    {
        var safeFileName = string.Join("-", fileName.Split(Path.GetInvalidFileNameChars().Append('/').Append('\\').ToArray()));
        return SaveAsync($"{userId}/cv-deliverables/{Guid.NewGuid()}-{safeFileName}", contentType, content, cancellationToken);
    }

    public Task DeleteBlobIfExistsAsync(string blobName, CancellationToken cancellationToken = default)
    {
        Files.TryRemove(blobName, out _);
        return Task.CompletedTask;
    }

    public Task<byte[]> DownloadAsync(string blobName, CancellationToken cancellationToken = default) =>
        Files.TryGetValue(blobName, out var file)
            ? Task.FromResult(file.Bytes)
            : throw new FileNotFoundException($"No fake blob named {blobName}.");

    public Task DeleteAllForUserAsync(Guid userId)
    {
        foreach (var key in Files.Keys.Where(k => k.StartsWith($"{userId}/", StringComparison.Ordinal)))
        {
            Files.TryRemove(key, out _);
        }
        return Task.CompletedTask;
    }

    public Uri GenerateReadSasUri(string blobName, TimeSpan? validFor = null, string? downloadFileName = null)
    {
        var baseUrl = (configuration["Testing:BackendBaseUrl"] ?? "http://localhost:5081").TrimEnd('/');
        var query = downloadFileName is null ? "" : $"?download={Uri.EscapeDataString(downloadFileName)}";
        return new Uri($"{baseUrl}/dev/fake-storage/{Uri.EscapeDataString(blobName)}{query}");
    }
}

// Stripe lookups answer from sessions, payment links and invoices that a
// test registered through POST /dev/fake-stripe/… (admin key required).
public class FakeStripeClient : IStripeClient
{
    private static readonly ConcurrentDictionary<string, StripeCheckoutSession> Sessions = new();
    private static readonly ConcurrentDictionary<string, StripePaymentLink> PaymentLinks = new();
    private static readonly ConcurrentDictionary<string, StripeInvoice> Invoices = new();

    public static void Register(StripeCheckoutSession session) => Sessions[session.Id] = session;
    public static void Register(StripePaymentLink link) => PaymentLinks[link.Id] = link;
    public static void Register(StripeInvoice invoice) => Invoices[invoice.Id] = invoice;

    public Task<StripeCheckoutSession?> GetSessionAsync(string sessionId) =>
        Task.FromResult(Sessions.TryGetValue(sessionId, out var s) ? s : null);

    public Task<StripePaymentLink?> GetPaymentLinkAsync(string paymentLinkId) =>
        Task.FromResult(PaymentLinks.TryGetValue(paymentLinkId, out var l) ? l : null);

    public Task<StripeInvoice?> GetInvoiceAsync(string invoiceId) =>
        Task.FromResult(Invoices.TryGetValue(invoiceId, out var i) ? i : null);
}

// By default every upload reads as a legible passport whose name matches the
// profile. A test file can say what it is with plain-text lines anywhere in
// it (the seed command and tests use these; a real file has none):
//   NOVIRA-TEST-TYPE: EducationCertificate | LanguageCertificate | Passport | Other
//   NOVIRA-TEST-EDUCATION: Bachelors      (HighSchool, TechnicalDiploma, Bachelors, Masters, Doctorate)
//   NOVIRA-TEST-FIELD: nursing            (an occupation field key)
//   NOVIRA-TEST-LANGUAGE: German B2       (German or English, then the level)
//   NOVIRA-TEST-CONCERN: Passport expired (any number; each becomes a concern)
public class FakeDocumentVerifier : IDocumentVerifier
{
    public Task<DocumentVerificationResult> VerifyAsync(string? profileFullName, byte[] fileBytes, string contentType)
    {
        var markers = ReadMarkers(fileBytes);
        string Marker(string key) => markers.TryGetValue(key, out var values) ? values[0] : "";

        var type = Enum.TryParse<DocumentType>(Marker("TYPE"), ignoreCase: true, out var parsed) ? parsed : DocumentType.Passport;
        var language = Marker("LANGUAGE").Split(' ', 2, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var isEducation = type == DocumentType.EducationCertificate;
        var isLanguage = type == DocumentType.LanguageCertificate;

        return Task.FromResult(new DocumentVerificationResult(
            DocumentTypeCategory: type.ToString(),
            DocumentTypeDetected: $"[test] {type}",
            ExtractedFullName: string.IsNullOrWhiteSpace(profileFullName) ? "[test] Person" : profileFullName,
            IssuerOrInstitution: "[test] Issuer",
            ExpiryDate: type == DocumentType.Passport ? "2030-01-01" : "",
            Legible: true,
            NameMatchesProfile: !string.IsNullOrWhiteSpace(profileFullName),
            Concerns: markers.TryGetValue("CONCERN", out var concerns) ? concerns : [],
            Summary: "[test] Stand-in document check, no AI call made.",
            DateOfBirth: type == DocumentType.Passport ? "2000-01-01" : "",
            Nationality: type == DocumentType.Passport ? "Egyptian" : "",
            DocumentNumber: "TEST0000",
            HighestEducationLevel: isEducation ? Marker("EDUCATION") : "",
            FieldOfStudy: isEducation && Marker("FIELD") != "" ? $"[test] {Marker("FIELD")}" : "",
            OccupationField: isEducation ? Marker("FIELD") : "",
            CertifiedLanguage: isLanguage && language.Length > 0 ? language[0] : "",
            CertifiedLevel: isLanguage && language.Length > 1 ? language[1] : ""));
    }

    private static Dictionary<string, List<string>> ReadMarkers(byte[] fileBytes)
    {
        var markers = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
        var text = System.Text.Encoding.UTF8.GetString(fileBytes);
        foreach (System.Text.RegularExpressions.Match match in
                 System.Text.RegularExpressions.Regex.Matches(text, @"NOVIRA-TEST-([A-Z]+):[ \t]*([^\r\n]*)"))
        {
            var key = match.Groups[1].Value;
            if (!markers.TryGetValue(key, out var list))
            {
                markers[key] = list = [];
            }
            list.Add(match.Groups[2].Value.Trim());
        }
        return markers;
    }
}

public class FakeCvGenerator : ICvGenerator
{
    public Task<CvGenerationOutcome> GenerateAsync(string promptText, CancellationToken cancellationToken = default) =>
        Task.FromResult(Outcome([new CvConversationTurn("user", promptText)], revision: false));

    public Task<CvGenerationOutcome> ReviseAsync(string conversationJson, string feedback, CancellationToken cancellationToken = default)
    {
        var turns = JsonSerializer.Deserialize<List<CvConversationTurn>>(conversationJson) ?? [];
        turns.Add(new CvConversationTurn("user", feedback));
        return Task.FromResult(Outcome(turns, revision: true));
    }

    private static CvGenerationOutcome Outcome(List<CvConversationTurn> turns, bool revision)
    {
        var result = new CvGenerationResult
        {
            Cv = new CvDraftContent
            {
                FullName = "[test] Candidate",
                Summary = revision ? "[test] Revised summary." : "[test] Summary drafted by the stand-in, no AI call made.",
                Experience = [new CvDraftExperienceEntry { Title = "[test] Trainee", Employer = "[test] Company", DateRange = "2024 – 2025", Bullets = ["[test] Did the work."] }],
                Education = [new CvDraftEducationEntry { Qualification = "[test] Secondary school", Institution = "[test] School", DateRange = "2020 – 2023" }],
                Skills = "[test] Teamwork",
                Languages = "[test] German B1",
            },
            CoverLetter = new CoverLetterDraftContent
            {
                RecipientLine = "[test] Sehr geehrte Damen und Herren,",
                Paragraphs = ["[test] Ich bewerbe mich um diesen Ausbildungsplatz."],
                ClosingLine = "[test] Mit freundlichen Grüßen",
            },
        };
        turns.Add(new CvConversationTurn("assistant", JsonSerializer.Serialize(result)));
        return new CvGenerationOutcome(result, JsonSerializer.Serialize(turns), 0, 0, 0, null);
    }
}

public class FakeProfileSummaryGenerator : IProfileSummaryGenerator
{
    public Task<ProfileSummaryOutcome> GenerateAsync(string promptText, CancellationToken cancellationToken = default) =>
        Task.FromResult(new ProfileSummaryOutcome(
            new ProfileSummaryResult("[test] A motivated candidate (stand-in summary, no AI call made)."), null));
}

// G15 stand-in: fixed "[test]" feedback, no paid call.
// Registered only through TestingMode, like the others.
public class FakeInterviewFeedbackGenerator : IInterviewFeedbackGenerator
{
    public Task<InterviewFeedbackOutcome> GenerateAsync(InterviewPrompt prompt, CancellationToken cancellationToken = default) =>
        Task.FromResult(new InterviewFeedbackOutcome(
            new InterviewFeedback(
                OnTopic: true,
                Strengths: ["[test] You answer the question directly."],
                ToAdd: ["[test] Say what you have already done in this field."],
                Corrections: [new InterviewCorrection("[test] ich habe gemacht", "[test] ich habe … gemacht", "[test] The past participle goes to the end.")],
                ImprovedAnswer: "[test] Ich interessiere mich für diesen Beruf, weil …"),
            null, 0, 0, 0));
}
