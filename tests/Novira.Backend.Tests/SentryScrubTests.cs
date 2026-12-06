using Novira.Backend.Services;
using Sentry;

namespace Novira.Backend.Tests;

public class SentryScrubTests
{
    [Fact]
    public void Drops_the_admin_key_credentials_and_query_strings()
    {
        var sentryEvent = new SentryEvent();
        sentryEvent.Request.Url = "https://api.novira.app/admin/users?email=someone@example.com";
        sentryEvent.Request.QueryString = "email=someone@example.com";
        sentryEvent.Request.Headers["X-Admin-Key"] = "secret";
        sentryEvent.Request.Headers["cookie"] = "novira_session=abc";
        sentryEvent.Request.Headers["Stripe-Signature"] = "t=1,v1=abc";
        sentryEvent.Request.Headers["User-Agent"] = "test";

        var scrubbed = SentrySetup.Scrub(sentryEvent);

        Assert.Equal("https://api.novira.app/admin/users", scrubbed.Request.Url);
        Assert.Null(scrubbed.Request.QueryString);
        Assert.Equal(["User-Agent"], scrubbed.Request.Headers.Keys);
    }
}
