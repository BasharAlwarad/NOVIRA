using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace Novira.Backend.Services;

// Minimal, reusable Resend sender for document-review emails (per-case
// decision emails + free-text admin messages). Deliberately separate from
// Program.cs's existing inline SendResultEmailAsync/BuildResultEmailHtml
// (the branded result email) rather than a refactor of already-working
// code — same Resend REST call shape, same "flaky/unconfigured provider
// must never mask an already-successful DB write" discipline: returns a
// bool rather than throwing, so callers can record RejectionMessageSent
// without failing the whole request if the email provider is down.
public class ResendEmailService(
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration,
    ILogger<ResendEmailService> logger) : IEmailSender
{
    public Task<bool> SendAsync(string toEmail, string subject, string html) =>
        SendAsync(toEmail, subject, html, new Dictionary<string, string>());

    public async Task<bool> SendAsync(string toEmail, string subject, string html, IReadOnlyDictionary<string, string> headers)
    {
        var apiKey = configuration["Resend:ApiKey"];
        var fromAddress = configuration["Resend:FromAddress"];

        if (string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(fromAddress))
        {
            return false;
        }

        object payload = headers.Count == 0
            ? new { from = fromAddress, to = new[] { toEmail }, subject, html }
            : new { from = fromAddress, to = new[] { toEmail }, subject, html, headers };

        using var httpClient = httpClientFactory.CreateClient();
        httpClient.Timeout = TimeSpan.FromSeconds(10);

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails")
        {
            Content = JsonContent.Create(payload),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        try
        {
            var response = await httpClient.SendAsync(request);
            return response.IsSuccessStatusCode;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogWarning(ex, "Failed to send email to {Email}.", toEmail);
            return false;
        }
    }

    // SendMessageNotificationAsync moved to EmailSenderExtensions
    // (ExternalServiceInterfaces.cs) so the test stand-in gets it too.
}
