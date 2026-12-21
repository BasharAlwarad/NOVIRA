using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Novira.Backend.Tests.Integration;

// §2.4 T3 (2026-12-21): security headers, CORS from settings, and the
// refusal to start outside Development without production settings.
[Collection(ApiCollection.Name)]
public class SecurityHeadersApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    [TestDbFact]
    public async Task Every_response_carries_the_security_headers()
    {
        var response = await Client.GetAsync("/");
        string Header(string name) => string.Join(",", response.Headers.GetValues(name));

        Assert.Equal("nosniff", Header("X-Content-Type-Options"));
        Assert.Equal("DENY", Header("X-Frame-Options"));
        Assert.Equal("no-referrer", Header("Referrer-Policy"));
        Assert.Equal("default-src 'none'; frame-ancestors 'none'", Header("Content-Security-Policy"));
        // Development: no HSTS (it would pin localhost to https).
        Assert.False(response.Headers.Contains("Strict-Transport-Security"));
    }

    [TestDbFact]
    public async Task Cors_allows_the_frontend_origin_only()
    {
        async Task<string?> AllowedOriginFor(string origin)
        {
            using var request = new HttpRequestMessage(HttpMethod.Options, "/opportunities");
            request.Headers.Add("Origin", origin);
            request.Headers.Add("Access-Control-Request-Method", "GET");
            var response = await Client.SendAsync(request);
            return response.Headers.TryGetValues("Access-Control-Allow-Origin", out var values) ? values.Single() : null;
        }

        // No Cors:AllowedOrigins in the test environment: the Development fallback.
        Assert.Equal("http://localhost:3000", await AllowedOriginFor("http://localhost:3000"));
        Assert.Null(await AllowedOriginFor("https://elsewhere.example"));
    }

    [TestDbFact]
    public void Outside_development_it_refuses_to_start_with_dev_settings()
    {
        // The test environment has a short admin key and proxy secret and no
        // CORS origin, i.e. exactly the settings production must not run with.
        using var production = new ProductionFactory();
        var error = Assert.ThrowsAny<Exception>(() => production.CreateClient());
        var messages = string.Join(" | ", Chain(error).Select(e => e.Message));
        Assert.Contains("Production settings missing", messages);
        Assert.Contains("Cors:AllowedOrigins", messages);
        Assert.Contains("Admin:Key", messages);
        Assert.Contains("Proxy:SharedSecret", messages);
    }

    private static IEnumerable<Exception> Chain(Exception? e)
    {
        for (; e is not null; e = e.InnerException) yield return e;
    }

    private sealed class ProductionFactory : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder) => builder.UseEnvironment("Production");
    }
}
