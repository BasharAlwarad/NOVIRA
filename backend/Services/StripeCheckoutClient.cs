using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Serialization;

namespace Novira.Backend.Services;

public record StripeCheckoutSession(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("payment_status")] string? PaymentStatus,
    [property: JsonPropertyName("amount_total")] long? AmountTotal,
    [property: JsonPropertyName("currency")] string? Currency,
    // The post-payment invoice Stripe created for this session (enabled on
    // every Payment Link since 2026-12-04); null for sessions from before
    // that, or if invoice creation is ever turned off on a link.
    [property: JsonPropertyName("invoice")] string? Invoice = null,
    // Set by /api/checkout (frontend) to the NOVIRA user id, so the webhook
    // knows whose payment this is without the redirect (added 2026-12-05).
    [property: JsonPropertyName("client_reference_id")] string? ClientReferenceId = null,
    // The Payment Link the session came from, and its NOVIRA tags (see
    // StripePaymentLink) if Stripe copied them onto the session.
    [property: JsonPropertyName("payment_link")] string? PaymentLink = null,
    [property: JsonPropertyName("metadata")] Dictionary<string, string>? Metadata = null,
    [property: JsonPropertyName("customer_details")] StripeCustomerDetails? CustomerDetails = null);

public record StripeCustomerDetails(
    [property: JsonPropertyName("email")] string? Email);

// Each NOVIRA Payment Link carries two metadata tags (set 2026-12-05):
// novira_tier = Tier1/Tier2/Tier3, novira_kind = access (a month of a
// plan) or success_fee (the Gold University success fee). That's how the
// webhook knows what a payment was for.
public record StripePaymentLink(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("metadata")] Dictionary<string, string>? Metadata);

// Only what the "Invoice" link on the Plan tab needs. Both URLs are
// Stripe-hosted; hosted_invoice_url is the invoice page with a download
// button, invoice_pdf the PDF itself.
public record StripeInvoice(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("number")] string? Number,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("hosted_invoice_url")] string? HostedInvoiceUrl,
    [property: JsonPropertyName("invoice_pdf")] string? InvoicePdf);

// Minimal, read-only Stripe REST wrapper — just enough to retrieve a
// Checkout Session and check what was actually paid, mirroring
// ResendEmailService's "thin wrapper over the provider's REST API, no SDK"
// pattern rather than pulling in the full Stripe.net package for one GET
// call. Auth follows Stripe's own documented curl pattern for this API
// (`curl https://api.stripe.com/... -u sk_...:`) — HTTP Basic with the
// secret key as username and no password.
public class StripeCheckoutClient(
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration,
    ILogger<StripeCheckoutClient> logger) : IStripeClient
{
    public Task<StripeCheckoutSession?> GetSessionAsync(string sessionId) =>
        GetAsync<StripeCheckoutSession>($"checkout/sessions/{Uri.EscapeDataString(sessionId)}", "checkout session");

    public Task<StripePaymentLink?> GetPaymentLinkAsync(string paymentLinkId) =>
        GetAsync<StripePaymentLink>($"payment_links/{Uri.EscapeDataString(paymentLinkId)}", "payment link");

    public Task<StripeInvoice?> GetInvoiceAsync(string invoiceId) =>
        GetAsync<StripeInvoice>($"invoices/{Uri.EscapeDataString(invoiceId)}", "invoice");

    private async Task<T?> GetAsync<T>(string path, string what) where T : class
    {
        var secretKey = configuration["Stripe:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey))
        {
            logger.LogError("Stripe:SecretKey is not configured — cannot look up a Stripe {What}.", what);
            return null;
        }

        using var httpClient = httpClientFactory.CreateClient();
        httpClient.Timeout = TimeSpan.FromSeconds(10);
        httpClient.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.ASCII.GetBytes($"{secretKey}:")));

        try
        {
            var response = await httpClient.GetAsync($"https://api.stripe.com/v1/{path}");

            if (!response.IsSuccessStatusCode)
            {
                // Covers both "not configured right" and "bad/expired id
                // from a tampered or stale redirect URL" — either way, the
                // caller should treat this as "could not verify," not a
                // hard 500.
                logger.LogWarning("Stripe {What} lookup failed: {StatusCode}", what, response.StatusCode);
                return null;
            }

            return await response.Content.ReadFromJsonAsync<T>();
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogError(ex, "Stripe {What} lookup threw.", what);
            return null;
        }
    }
}
