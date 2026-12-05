using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

// The Stripe webhook (built 2026-12-05). Before this, a payment only counted
// if the user's browser came back to /account?checkout_session=… after
// paying: someone who closed the tab paid and got nothing, and nothing told
// the founder. Stripe now also calls this endpoint server-to-server for every
// completed checkout, and it records the payment through the same
// PaymentRecorder as the redirect — whichever arrives first wins, the other
// finds it already recorded.
//
// How a payment is matched:
// - who: client_reference_id, which /api/checkout (frontend) adds to every
//   Payment Link URL as the signed-in user's id;
// - what: the Payment Link's metadata tags novira_tier / novira_kind
//   (StripePaymentLink), read from the session or, if Stripe didn't copy
//   them there, from the link itself.
// A paid session with no usable account goes to the Revenue page's
// "Payments needing attention" with the payer's email.
//
// Security: no session or admin key — the Stripe-Signature header is the
// auth, checked against Stripe:WebhookSecret (HMAC-SHA256 over
// "{timestamp}.{raw body}", Stripe's documented scheme) with a 5-minute
// replay window. Everything recorded is re-read from Stripe's API anyway
// (PaymentRecorder fetches the session), so a forged body can't invent a
// payment even if a secret ever leaked.
//
// Setup (go-live checklist): in the Stripe Dashboard add an endpoint
// https://<backend>/stripe/webhook for checkout.session.completed and
// checkout.session.async_payment_succeeded, and set its signing secret as
// Stripe:WebhookSecret. Locally Stripe can't reach this, so the redirect
// stays the path there.
public static class StripeWebhookEndpoints
{
    private static readonly TimeSpan SignatureTolerance = TimeSpan.FromMinutes(5);

    public static void MapStripeWebhookEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/stripe/webhook", async (
            HttpRequest request,
            IConfiguration configuration,
            AppDbContext db,
            StripeCheckoutClient stripe,
            PaymentRecorder recorder,
            ILoggerFactory loggerFactory) =>
        {
            var logger = loggerFactory.CreateLogger("StripeWebhook");

            var secret = configuration["Stripe:WebhookSecret"];
            if (string.IsNullOrWhiteSpace(secret))
            {
                logger.LogError("Stripe webhook called but Stripe:WebhookSecret is not configured.");
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }

            // The signature covers the exact bytes Stripe sent.
            using var buffer = new MemoryStream();
            await request.Body.CopyToAsync(buffer);
            var body = buffer.ToArray();

            if (!IsValidSignature(body, request.Headers["Stripe-Signature"].ToString(), secret, DateTimeOffset.UtcNow))
            {
                logger.LogWarning("Stripe webhook rejected: bad or missing signature.");
                return Results.BadRequest();
            }

            using var json = JsonDocument.Parse(body);
            var root = json.RootElement;
            var eventType = root.GetProperty("type").GetString();
            if (eventType is not ("checkout.session.completed" or "checkout.session.async_payment_succeeded"))
            {
                return Results.Ok(); // not an event this app acts on
            }

            var sessionObject = root.GetProperty("data").GetProperty("object");
            var sessionId = sessionObject.GetProperty("id").GetString()!;
            // Card payments are "paid" on completion; delayed methods arrive
            // as completed-but-unpaid first, then async_payment_succeeded.
            if (GetString(sessionObject, "payment_status") != "paid")
            {
                return Results.Ok();
            }

            var session = await stripe.GetSessionAsync(sessionId);
            if (session is null)
            {
                return Results.StatusCode(StatusCodes.Status500InternalServerError); // Stripe retries
            }

            var metadata = session.Metadata ?? [];
            if (!metadata.ContainsKey("novira_tier") && session.PaymentLink is not null)
            {
                var link = await stripe.GetPaymentLinkAsync(session.PaymentLink);
                if (link is null)
                {
                    return Results.StatusCode(StatusCodes.Status500InternalServerError);
                }
                metadata = link.Metadata ?? [];
            }

            if (!metadata.TryGetValue("novira_tier", out var tierTag) || !Enum.TryParse<PurchaseTier>(tierTag, out var tier))
            {
                // Not one of the plan links (e.g. the retired application-help
                // link) — nothing this app records.
                logger.LogInformation("Stripe webhook: session {SessionId} has no NOVIRA tier tag — ignored.", sessionId);
                return Results.Ok();
            }
            var isSuccessFee = metadata.GetValueOrDefault("novira_kind") == "success_fee";

            User? user = null;
            if (Guid.TryParse(session.ClientReferenceId, out var userId))
            {
                user = await db.Users.FindAsync(userId);
            }
            if (user is null)
            {
                await recorder.LogUnmatchedAsync(session, tier, session.ClientReferenceId is null
                    ? "Paid without an account reference (link opened outside the app?) — find the account by email, then grant or refund."
                    : "Paid for an account that no longer exists — refund.");
                return Results.Ok();
            }

            var result = isSuccessFee
                ? await recorder.RecordSuccessFeeAsync(user, sessionId)
                : await recorder.RecordAccessPaymentAsync(user, tier, sessionId);

            logger.LogInformation("Stripe webhook: session {SessionId} for user {UserId} → {Outcome}", sessionId, user.Id, result.Outcome);
            return result.Outcome == PaymentOutcome.StripeUnavailable
                ? Results.StatusCode(StatusCodes.Status500InternalServerError)
                : Results.Ok();
        });
    }

    // Stripe-Signature: t=<unix seconds>,v1=<hex hmac>[,v1=…] — any v1 may
    // match (Stripe sends several while a secret is being rolled).
    public static bool IsValidSignature(byte[] body, string header, string secret, DateTimeOffset now)
    {
        if (string.IsNullOrWhiteSpace(header))
        {
            return false;
        }

        string? timestamp = null;
        var signatures = new List<string>();
        foreach (var part in header.Split(','))
        {
            var kv = part.Split('=', 2);
            if (kv.Length != 2) continue;
            if (kv[0] == "t") timestamp = kv[1];
            else if (kv[0] == "v1") signatures.Add(kv[1]);
        }

        if (timestamp is null || signatures.Count == 0 || !long.TryParse(timestamp, out var unixSeconds))
        {
            return false;
        }
        if ((now - DateTimeOffset.FromUnixTimeSeconds(unixSeconds)).Duration() > SignatureTolerance)
        {
            return false;
        }

        var signedPayload = Encoding.UTF8.GetBytes(timestamp + ".").Concat(body).ToArray();
        var expected = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), signedPayload);
        foreach (var signature in signatures)
        {
            byte[] given;
            try
            {
                given = Convert.FromHexString(signature);
            }
            catch (FormatException)
            {
                continue;
            }
            if (CryptographicOperations.FixedTimeEquals(given, expected))
            {
                return true;
            }
        }
        return false;
    }

    private static string? GetString(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
}
