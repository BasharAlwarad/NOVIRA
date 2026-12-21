using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Novira.Backend.Data;
using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Tests.Integration;

// API tests (testing track Stage 2, MVP plan §1.5 item 4). They start the
// real app in memory (WebApplicationFactory) against the LOCAL test database
// (NOVIRA_TEST_DB=1, so DatabaseConnection refuses any non-local host) with
// the stand-ins for every outside service on (Testing:FakeExternalServices):
// no email, no Azure, no Stripe, no paid AI call.
//
// Each test makes its own @example.com users and listings and deletes them
// in DisposeAsync. Without ConnectionStrings:TestDatabase (user-secrets
// locally, an environment variable in CI) the tests are skipped.

public static class TestDatabase
{
    public static readonly string? ConnectionString = new ConfigurationBuilder()
        .AddUserSecrets(typeof(Program).Assembly, optional: true)
        .AddEnvironmentVariables()
        .Build()
        .GetConnectionString("TestDatabase");

    public const string SkipReason =
        "No local test database configured (ConnectionStrings:TestDatabase) — see docs/engineering/Testing.md §4.";
}

/// <summary>A [Fact] that is skipped when no local test database is configured.</summary>
public sealed class TestDbFactAttribute : FactAttribute
{
    public TestDbFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(TestDatabase.ConnectionString))
        {
            Skip = TestDatabase.SkipReason;
        }
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<NoviraApiFactory>
{
    public const string Name = "API (test database)";
}

public sealed class NoviraApiFactory : WebApplicationFactory<Program>
{
    public const string AdminKey = "integration-test-admin-key";
    public const string WebhookSecret = "whsec_integration_test";
    public const string ProxySecret = "integration-test-proxy-secret";

    static NoviraApiFactory()
    {
        // Environment variables, not UseSetting: Program reads these while
        // the builder is created (DatabaseConnection, TestingMode), and they
        // must beat the real values in user-secrets. Only this test process
        // sees them.
        Environment.SetEnvironmentVariable(DatabaseConnection.TestModeVariable, "1");
        Environment.SetEnvironmentVariable("Testing__FakeExternalServices", "true");
        Environment.SetEnvironmentVariable("Admin__Key", AdminKey);
        Environment.SetEnvironmentVariable("Stripe__WebhookSecret", WebhookSecret);
        Environment.SetEnvironmentVariable("Proxy__SharedSecret", ProxySecret);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureTestServices(services =>
        {
            // No hourly reminder job during tests.
            var reminder = services.Where(d => d.ImplementationType == typeof(ReminderBackgroundService)).ToList();
            foreach (var descriptor in reminder)
            {
                services.Remove(descriptor);
            }

            // Every in-memory request has no client address, so the per-IP
            // limits (20 sign-ins a minute) would be one bucket for the whole
            // run. Give each request its own address.
            services.AddSingleton<IStartupFilter, FreshClientAddressFilter>();
        });
    }

    private sealed class FreshClientAddressFilter : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, nextMiddleware) =>
            {
                context.Connection.RemoteIpAddress = new IPAddress(RandomNumberGenerator.GetBytes(4));
                return nextMiddleware(context);
            });
            next(app);
        };
    }
}

public sealed record TestUser(Guid Id, string Email, string SessionToken);

/// <summary>
/// Per-test helper: signs users up through the real API, calls it as a user
/// or as the admin, and deletes everything it created afterwards.
/// </summary>
public abstract class ApiTestBase(NoviraApiFactory factory) : IAsyncLifetime
{
    protected static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    protected NoviraApiFactory Factory { get; } = factory;
    protected HttpClient Client { get; } = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });

    private readonly List<Guid> _users = [];
    private readonly List<Guid> _opportunities = [];

    public Task InitializeAsync() => Task.CompletedTask;

    public async Task DisposeAsync()
    {
        foreach (var userId in _users)
        {
            var response = await AdminAsync(HttpMethod.Delete, $"/admin/users/{userId}");
            Assert.True(response.StatusCode is HttpStatusCode.NoContent or HttpStatusCode.NotFound,
                $"Cleanup: deleting test user {userId} returned {(int)response.StatusCode}");
        }

        await WithDbAsync(async db =>
        {
            // Deleting a user keeps their payments in the billing archive
            // (by design); test payments don't belong there.
            await db.ArchivedPurchases.Where(a => _users.Contains(a.FormerUserId)).ExecuteDeleteAsync();
            await db.MatchInteractions.Where(i => _opportunities.Contains(i.OpportunityId)).ExecuteDeleteAsync();
            await db.MatchActivities.Where(a => _opportunities.Contains(a.OpportunityId)).ExecuteDeleteAsync();
            await db.CvRequests.Where(r => _opportunities.Contains(r.OpportunityId)).ExecuteDeleteAsync();
            await db.Opportunities.Where(o => _opportunities.Contains(o.Id)).ExecuteDeleteAsync();

            Assert.False(await db.Users.AnyAsync(u => _users.Contains(u.Id)), "Cleanup: a test user is still there");
            Assert.False(await db.Opportunities.AnyAsync(o => _opportunities.Contains(o.Id)), "Cleanup: a test listing is still there");
        });
        Client.Dispose();
    }

    // ---- database -------------------------------------------------------

    protected async Task WithDbAsync(Func<AppDbContext, Task> action)
    {
        using var scope = Factory.Services.CreateScope();
        await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    protected async Task<T> WithDbAsync<T>(Func<AppDbContext, Task<T>> action)
    {
        using var scope = Factory.Services.CreateScope();
        return await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    // ---- sign-in --------------------------------------------------------

    protected static string NewEmail() => $"it-{Guid.NewGuid():N}@example.com";

    protected static object DefaultProfile(string occupationField = "welding") => new
    {
        country = "egypt",
        highestEducation = "HighSchool",
        occupationField,
        desiredPath = "Ausbildung",
        germanLevel = "B1",
        startTimeline = "AsSoonAsPossible",
    };

    /// <summary>Requests a sign-in email and returns the dev-store entry (code + link).</summary>
    protected async Task<DevMagicLinkEntry> RequestLinkAsync(string email, object? profile = null)
    {
        var response = await Client.PostAsJsonAsync("/auth/request-link", new { email, profile = profile ?? DefaultProfile() });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var store = Factory.Services.GetRequiredService<DevMagicLinkStore>();
        return store.GetRecent().First(e => e.Email == email);
    }

    protected Task<HttpResponseMessage> VerifyCodeAsync(string email, string code) =>
        Client.PostAsJsonAsync("/auth/verify", new { email, code });

    /// <summary>Signs a new @example.com user up by code; deleted after the test.</summary>
    protected async Task<TestUser> SignUpAsync(object? profile = null)
    {
        var email = NewEmail();
        var entry = await RequestLinkAsync(email, profile);
        var verify = await VerifyCodeAsync(email, entry.Code);
        Assert.Equal(HttpStatusCode.OK, verify.StatusCode);
        var token = (await ReadJsonAsync(verify))["sessionToken"]!.GetValue<string>();

        var me = await ReadJsonAsync(await UserAsync(token, HttpMethod.Get, "/auth/me"));
        var user = new TestUser(Guid.Parse(me["id"]!.GetValue<string>()), email, token);
        _users.Add(user.Id);
        return user;
    }

    /// <summary>Marks a user created outside SignUpAsync (by email) for deletion after the test.</summary>
    protected async Task TrackAsync(string email)
    {
        var id = await WithDbAsync(db => db.Users.Where(u => u.Email == email).Select(u => u.Id).SingleAsync());
        _users.Add(id);
    }

    /// <summary>Pays for a plan through the redirect path with a stand-in Stripe session.</summary>
    protected async Task<string> PayAsync(TestUser user, string tier)
    {
        var sessionId = RegisterPaidSession(user, tier);
        var response = await UserAsync(user, HttpMethod.Post, "/purchases/verify-session", new { tier, sessionId });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(tier, (await ReadJsonAsync(response))["effectiveTier"]!.GetValue<string>());
        return sessionId;
    }

    protected static string RegisterPaidSession(TestUser user, string tier)
    {
        var euros = tier switch { "Tier1" => 5, "Tier2" => 20, _ => throw new ArgumentOutOfRangeException(nameof(tier)) };
        var sessionId = $"cs_test_it_{Guid.NewGuid():N}";
        FakeStripeClient.Register(new StripeCheckoutSession(
            sessionId, "paid", euros * 100, "eur",
            ClientReferenceId: user.Id.ToString(),
            Metadata: new Dictionary<string, string> { ["novira_tier"] = tier, ["novira_kind"] = "access" }));
        return sessionId;
    }

    // ---- listings -------------------------------------------------------

    /// <summary>Creates a listing through the admin API (lands Pending); deleted after the test.</summary>
    protected async Task<Guid> CreateListingAsync(string? occupationField = "welding", DateOnly? deadline = null)
    {
        var response = await AdminAsync(HttpMethod.Post, "/admin/opportunities", new
        {
            title = $"[test] Ausbildung {Guid.NewGuid():N}"[..40],
            provider = "[test] Provider GmbH",
            path = "Ausbildung",
            location = "Berlin",
            occupationField,
            requiresCertifiedLanguageProof = false,
            applicationDeadline = deadline?.ToString("yyyy-MM-dd"),
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await ReadJsonAsync(response);
        Assert.Equal("Pending", body["status"]!.GetValue<string>());
        var id = Guid.Parse(body["id"]!.GetValue<string>());
        _opportunities.Add(id);
        return id;
    }

    protected Task<HttpResponseMessage> SetListingStatusAsync(Guid id, string status) =>
        AdminAsync(HttpMethod.Patch, $"/admin/opportunities/{id}", new { status });

    protected async Task<List<Guid>> MatchIdsAsync(TestUser user)
    {
        var response = await UserAsync(user, HttpMethod.Get, "/matches");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await ReadJsonAsync(response))["matches"]!.AsArray()
            .Select(m => Guid.Parse(m!["opportunityId"]!.GetValue<string>()))
            .ToList();
    }

    // ---- HTTP -----------------------------------------------------------

    protected Task<HttpResponseMessage> UserAsync(TestUser user, HttpMethod method, string url, object? body = null) =>
        UserAsync(user.SessionToken, method, url, body);

    protected Task<HttpResponseMessage> UserAsync(string sessionToken, HttpMethod method, string url, object? body = null) =>
        SendAsync(method, url, body, ("X-Session-Token", sessionToken));

    protected Task<HttpResponseMessage> AdminAsync(HttpMethod method, string url, object? body = null, string? key = NoviraApiFactory.AdminKey) =>
        key is null ? SendAsync(method, url, body) : SendAsync(method, url, body, ("X-Admin-Key", key));

    protected async Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, object? body, params (string Name, string Value)[] headers)
    {
        using var request = new HttpRequestMessage(method, url);
        foreach (var (name, value) in headers)
        {
            request.Headers.Add(name, value);
        }
        if (body is not null)
        {
            request.Content = JsonContent.Create(body, options: Json);
        }
        return await Client.SendAsync(request);
    }

    /// <summary>Posts a Stripe event signed the way Stripe signs it (t=…,v1=HMAC-SHA256).</summary>
    protected Task<HttpResponseMessage> PostSignedWebhookAsync(string json, string secret = NoviraApiFactory.WebhookSecret)
    {
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
        var signature = Convert.ToHexString(
            HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{timestamp}.{json}"))).ToLowerInvariant();
        var request = new HttpRequestMessage(HttpMethod.Post, "/stripe/webhook")
        {
            Content = new StringContent(json, Encoding.UTF8, new MediaTypeHeaderValue("application/json")),
        };
        request.Headers.Add("Stripe-Signature", $"t={timestamp},v1={signature}");
        return Client.SendAsync(request);
    }

    protected static async Task<JsonObject> ReadJsonAsync(HttpResponseMessage response)
    {
        var text = await response.Content.ReadAsStringAsync();
        return JsonNode.Parse(text)?.AsObject()
            ?? throw new InvalidOperationException($"Expected a JSON object, got: {text}");
    }

    protected static async Task<string?> MessageAsync(HttpResponseMessage response) =>
        (await ReadJsonAsync(response))["message"]?.GetValue<string>();
}
