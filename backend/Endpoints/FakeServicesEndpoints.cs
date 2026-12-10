using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Endpoints;

// Routes that only exist while the stand-ins are on (TestingMode.UseFakes:
// Development + local test database + Testing:FakeExternalServices). Used by
// the API and browser tests (MVP plan §1.5, testing track, 2026-12-10).
public static class FakeServicesEndpoints
{
    public static void MapFakeServicesEndpoints(this IEndpointRouteBuilder app)
    {
        // Stands in for a short-lived Azure SAS read link. Blob names contain
        // the user id and a fresh GUID, like the real ones.
        app.MapGet("/dev/fake-storage/{**blobName}", (string blobName, string? download) =>
        {
            if (!FakeDocumentStorage.TryGet(Uri.UnescapeDataString(blobName), out var file))
            {
                return Results.NotFound(new { message = "No such test file." });
            }
            return Results.File(file.Bytes, file.ContentType, download);
        });

        var stripe = app.MapGroup("/dev/fake-stripe").AddEndpointFilter<AdminAuthFilter>();

        // A test registers what Stripe "knows" before it sends a signed
        // webhook event or a redirect with this session id.
        stripe.MapPost("/sessions", (StripeCheckoutSession session) =>
        {
            FakeStripeClient.Register(session);
            return Results.Ok(new { session.Id });
        });
        stripe.MapPost("/payment-links", (StripePaymentLink link) =>
        {
            FakeStripeClient.Register(link);
            return Results.Ok(new { link.Id });
        });
        stripe.MapPost("/invoices", (StripeInvoice invoice) =>
        {
            FakeStripeClient.Register(invoice);
            return Results.Ok(new { invoice.Id });
        });

        // What the stand-in "sent" to one address (newest last).
        app.MapGet("/dev/fake-email", (string to, FakeEmailOutbox outbox) => Results.Ok(outbox.For(to)))
            .AddEndpointFilter<AdminAuthFilter>();
    }
}
