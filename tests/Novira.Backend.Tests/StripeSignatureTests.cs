using System.Security.Cryptography;
using System.Text;
using Novira.Backend.Endpoints;

namespace Novira.Backend.Tests;

// The Stripe webhook's only authentication (StripeWebhookEndpoints).
public class StripeSignatureTests
{
    private const string Secret = "whsec_test_secret";
    private static readonly byte[] Body = Encoding.UTF8.GetBytes("{\"id\":\"evt_test\"}");

    private static string Sign(long unixSeconds, string secret = Secret, byte[]? body = null)
    {
        var payload = Encoding.UTF8.GetBytes($"{unixSeconds}.").Concat(body ?? Body).ToArray();
        return Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), payload)).ToLowerInvariant();
    }

    private static readonly DateTimeOffset Now = DateTimeOffset.FromUnixTimeSeconds(1_800_000_000);
    private static long T => Now.ToUnixTimeSeconds();

    [Fact]
    public void Accepts_a_correct_signature() =>
        Assert.True(StripeWebhookEndpoints.IsValidSignature(Body, $"t={T},v1={Sign(T)}", Secret, Now));

    [Fact]
    public void Accepts_any_matching_v1_while_a_secret_rolls() =>
        Assert.True(StripeWebhookEndpoints.IsValidSignature(Body, $"t={T},v1={Sign(T, "old")},v1={Sign(T)}", Secret, Now));

    [Fact]
    public void Rejects_the_wrong_secret() =>
        Assert.False(StripeWebhookEndpoints.IsValidSignature(Body, $"t={T},v1={Sign(T, "whsec_other")}", Secret, Now));

    [Fact]
    public void Rejects_a_changed_body() =>
        Assert.False(StripeWebhookEndpoints.IsValidSignature(Encoding.UTF8.GetBytes("{\"id\":\"evt_forged\"}"), $"t={T},v1={Sign(T)}", Secret, Now));

    [Fact]
    public void Rejects_an_old_timestamp()
    {
        var old = T - 600;
        Assert.False(StripeWebhookEndpoints.IsValidSignature(Body, $"t={old},v1={Sign(old)}", Secret, Now));
    }

    [Theory]
    [InlineData("")]
    [InlineData("v1=abc")]
    [InlineData("t=notanumber,v1=abc")]
    [InlineData("t=1800000000,v1=not-hex")]
    public void Rejects_malformed_headers(string header) =>
        Assert.False(StripeWebhookEndpoints.IsValidSignature(Body, header, Secret, Now));
}
