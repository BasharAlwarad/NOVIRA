using Sentry;

namespace Novira.Backend.Services;

// Backend error monitoring (docs/product/App-Review.md E3, 2026-12-06). Off unless
// Sentry:Dsn is configured (use the EU, de.sentry.io, project's DSN).
// Errors only — no performance tracing. Never sends who the user is or
// anything that works as a credential: SendDefaultPii is off (no user,
// IP or cookies), request bodies are never attached, and BeforeSend also
// drops the admin key, cookie and authorization headers and every query
// string.
public static class SentrySetup
{
    private static readonly string[] SensitiveHeaders = ["X-Admin-Key", "Cookie", "Authorization", "Stripe-Signature"];

    public static void AddNoviraSentry(this WebApplicationBuilder builder)
    {
        var dsn = builder.Configuration["Sentry:Dsn"];
        if (string.IsNullOrWhiteSpace(dsn))
        {
            return;
        }

        builder.WebHost.UseSentry(options =>
        {
            options.Dsn = dsn;
            options.Environment = builder.Environment.EnvironmentName;
            options.SendDefaultPii = false;
            options.MaxRequestBodySize = Sentry.Extensibility.RequestSize.None;
            options.TracesSampleRate = 0;
            options.SetBeforeSend(Scrub);
        });
    }

    public static SentryEvent Scrub(SentryEvent sentryEvent)
    {
        var request = sentryEvent.Request;
        request.QueryString = null;
        if (request.Url is not null)
        {
            request.Url = request.Url.Split('?')[0];
        }
        foreach (var header in SensitiveHeaders)
        {
            var key = request.Headers.Keys.FirstOrDefault(k => string.Equals(k, header, StringComparison.OrdinalIgnoreCase));
            if (key is not null)
            {
                request.Headers.Remove(key);
            }
        }
        request.Cookies = null;
        return sentryEvent;
    }
}
