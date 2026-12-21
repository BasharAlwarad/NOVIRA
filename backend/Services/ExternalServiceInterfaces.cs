namespace Novira.Backend.Services;

// The six outside services the app talks to, each behind a small
// interface so tests can swap in a stand-in (backend/Services/Fakes/,
// MVP plan §1.5, stage 1 of the testing track, 2026-12-10). The real
// classes are unchanged; Program.cs decides which implementation runs —
// stand-ins only when TestingMode.UseFakes(...) says so (Development +
// local test database + Testing:FakeExternalServices=true).

// Resend (ResendEmailService). Returns false instead of throwing, so a
// flaky provider never masks an already-saved database write.
public interface IEmailSender
{
    Task<bool> SendAsync(string toEmail, string subject, string html);

    // G6 (2026-12-21): with extra headers (List-Unsubscribe). Senders that
    // can't set headers fall back to the plain send.
    Task<bool> SendAsync(string toEmail, string subject, string html, IReadOnlyDictionary<string, string> headers) =>
        SendAsync(toEmail, subject, html);
}

public static class EmailSenderExtensions
{
    // The content-free "you have an update" ping used once messaging moved
    // in-app (2026-08-27) — document decisions and admin free-text messages
    // write a real Message row (DocumentsAdminEndpoints.cs); this is just the
    // notification that one arrived. A failure here never loses the message
    // itself — it's already persisted before this is called.
    public static Task<bool> SendMessageNotificationAsync(this IEmailSender sender, string toEmail) => sender.SendAsync(
        toEmail,
        "You have a new update on NOVIRA",
        """
        <div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
          <p style="margin:0 0 16px;font-size:13px;font-weight:700;letter-spacing:3px;color:#059669;">NOVIRA</p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">You have a new message from our team — sign in to your NOVIRA account to read it.</p>
        </div>
        """);
}

// Azure Blob Storage (AzureBlobStorageService).
public interface IDocumentStorage
{
    Task<string> UploadAsync(Guid userId, Guid documentId, string originalFileName, string contentType, Stream content, CancellationToken cancellationToken = default);
    Task<string> UploadIntakePhotoAsync(Guid userId, string contentType, Stream content, CancellationToken cancellationToken = default);
    Task<string> UploadCvDeliverableAsync(Guid userId, string fileName, string contentType, Stream content, CancellationToken cancellationToken = default);
    Task DeleteBlobIfExistsAsync(string blobName, CancellationToken cancellationToken = default);
    Task<byte[]> DownloadAsync(string blobName, CancellationToken cancellationToken = default);
    Task DeleteAllForUserAsync(Guid userId);
    Uri GenerateReadSasUri(string blobName, TimeSpan? validFor = null, string? downloadFileName = null);
}

// Stripe REST lookups (StripeCheckoutClient).
public interface IStripeClient
{
    Task<StripeCheckoutSession?> GetSessionAsync(string sessionId);
    Task<StripePaymentLink?> GetPaymentLinkAsync(string paymentLinkId);
    Task<StripeInvoice?> GetInvoiceAsync(string invoiceId);
}

// Anthropic: document checks (DocumentVerificationService).
public interface IDocumentVerifier
{
    Task<DocumentVerificationResult> VerifyAsync(string? profileFullName, byte[] fileBytes, string contentType);
}

// Anthropic: Silver CV and cover-letter drafts (CvGenerationService).
public interface ICvGenerator
{
    Task<CvGenerationOutcome> GenerateAsync(string promptText, CancellationToken cancellationToken = default);
    Task<CvGenerationOutcome> ReviseAsync(string conversationJson, string feedback, CancellationToken cancellationToken = default);
}

// Anthropic: the profile summary draft (ProfileSummaryGenerationService).
public interface IProfileSummaryGenerator
{
    Task<ProfileSummaryOutcome> GenerateAsync(string promptText, CancellationToken cancellationToken = default);
}
