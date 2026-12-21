using System.Net;

namespace Novira.Backend.Tests.Integration;

// §2.4 T2 (2026-12-21): the backend's limits are per visitor, not one bucket
// for everything that comes through the Next.js proxy.
[Collection(ApiCollection.Name)]
public class RateLimitApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private const string Url = "/opportunity-counts/by-field/nursing"; // 20 a minute, no side effects

    private Task<HttpResponseMessage> ThroughProxyAsync(string visitor, string key = NoviraApiFactory.ProxySecret) =>
        SendAsync(HttpMethod.Get, Url, null, ("X-Novira-Proxy-Key", key), ("X-Novira-Client-Address", visitor));

    [TestDbFact]
    public async Task Visitors_through_the_proxy_each_get_their_own_limit()
    {
        var a = $"203.0.113.{Random.Shared.Next(1, 250)}-{Guid.NewGuid():N}";
        var b = $"198.51.100.{Random.Shared.Next(1, 250)}-{Guid.NewGuid():N}";

        for (var i = 0; i < 20; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await ThroughProxyAsync(a)).StatusCode);
        }
        Assert.Equal(HttpStatusCode.TooManyRequests, (await ThroughProxyAsync(a)).StatusCode);

        // Another visitor is not affected by A's use.
        Assert.Equal(HttpStatusCode.OK, (await ThroughProxyAsync(b)).StatusCode);

        // Without the right key the address header is not believed: the call
        // is counted by its own connection address, so naming A changes nothing.
        Assert.Equal(HttpStatusCode.OK, (await ThroughProxyAsync(a, key: "wrong-key")).StatusCode);
    }
}
