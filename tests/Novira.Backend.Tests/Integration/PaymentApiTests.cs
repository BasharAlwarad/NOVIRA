using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace Novira.Backend.Tests.Integration;

// A payment is recorded exactly once, whichever of the Stripe webhook and
// the browser redirect (/purchases/verify-session) arrives first.
[Collection(ApiCollection.Name)]
public class PaymentApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private static string CheckoutCompleted(string sessionId) => JsonSerializer.Serialize(new
    {
        id = $"evt_test_{Guid.NewGuid():N}",
        type = "checkout.session.completed",
        data = new { @object = new { id = sessionId, payment_status = "paid" } },
    });

    private Task<int> PurchaseCountAsync(TestUser user, string sessionId) =>
        WithDbAsync(db => db.Purchases.CountAsync(p => p.UserId == user.Id && p.StripeSessionId == sessionId));

    [TestDbFact]
    public async Task Signed_webhook_records_the_payment_once_even_with_the_redirect()
    {
        var user = await SignUpAsync();
        var sessionId = RegisterPaidSession(user, "Tier1");

        Assert.Equal(HttpStatusCode.OK, (await PostSignedWebhookAsync(CheckoutCompleted(sessionId))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await PostSignedWebhookAsync(CheckoutCompleted(sessionId))).StatusCode); // Stripe retries
        Assert.Equal(1, await PurchaseCountAsync(user, sessionId)); // the webhook alone recorded it

        // The browser comes back after the webhook: a recent payment still
        // reads as a fresh confirmation (PurchasesEndpoints'
        // FreshConfirmationWindow), but nothing is written twice.
        var redirect = await UserAsync(user, HttpMethod.Post, "/purchases/verify-session", new { tier = "Tier1", sessionId });
        Assert.Equal(HttpStatusCode.OK, redirect.StatusCode);
        Assert.Equal("Tier1", (await ReadJsonAsync(redirect))["effectiveTier"]!.GetValue<string>());

        Assert.Equal(1, await PurchaseCountAsync(user, sessionId));
    }

    [TestDbFact]
    public async Task Redirect_first_then_webhook_still_records_once()
    {
        var user = await SignUpAsync();
        var sessionId = await PayAsync(user, "Tier2");

        Assert.Equal(HttpStatusCode.OK, (await PostSignedWebhookAsync(CheckoutCompleted(sessionId))).StatusCode);

        Assert.Equal(1, await PurchaseCountAsync(user, sessionId));
    }

    [TestDbFact]
    public async Task Webhook_with_a_wrong_signature_records_nothing()
    {
        var user = await SignUpAsync();
        var sessionId = RegisterPaidSession(user, "Tier1");

        var response = await PostSignedWebhookAsync(CheckoutCompleted(sessionId), secret: "whsec_not_the_real_one");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        Assert.Equal(0, await PurchaseCountAsync(user, sessionId));
        var me = await ReadJsonAsync(await UserAsync(user, HttpMethod.Get, "/auth/me"));
        Assert.Equal("Free", me["effectiveTier"]!.GetValue<string>());
    }

    [TestDbFact]
    public async Task Redirect_for_an_unpaid_session_grants_nothing()
    {
        var user = await SignUpAsync();
        var sessionId = $"cs_test_it_{Guid.NewGuid():N}";
        Novira.Backend.Services.Fakes.FakeStripeClient.Register(new Novira.Backend.Services.StripeCheckoutSession(
            sessionId, "unpaid", 500, "eur", ClientReferenceId: user.Id.ToString()));

        var response = await UserAsync(user, HttpMethod.Post, "/purchases/verify-session", new { tier = "Tier1", sessionId });
        Assert.False(response.IsSuccessStatusCode, $"An unpaid session was accepted ({(int)response.StatusCode})");
        Assert.Equal(0, await PurchaseCountAsync(user, sessionId));
    }
}
