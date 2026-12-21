using System.Net;
using Microsoft.AspNetCore.Http;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// §2.4 T2 (2026-12-21): Services/ClientAddress.cs.
public class ClientAddressTests
{
    private static HttpContext Request(string? forwardedFor = null, string? key = null, string? visitor = null)
    {
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("10.0.0.9");
        if (forwardedFor is not null) context.Request.Headers["X-Forwarded-For"] = forwardedFor;
        if (key is not null) context.Request.Headers[ClientAddress.ProxyKeyHeader] = key;
        if (visitor is not null) context.Request.Headers[ClientAddress.ClientAddressHeader] = visitor;
        return context;
    }

    [Fact]
    public void The_frontends_visitor_address_counts_only_with_the_right_secret()
    {
        Assert.Equal("visitor:203.0.113.7", ClientAddress.For(Request(key: "s3cret", visitor: "203.0.113.7"), "s3cret", 0));
        Assert.Equal("direct:10.0.0.9", ClientAddress.For(Request(key: "guess", visitor: "203.0.113.7"), "s3cret", 0));
        // No secret configured (local dev): nothing is believed.
        Assert.Equal("direct:10.0.0.9", ClientAddress.For(Request(key: "", visitor: "203.0.113.7"), null, 0));
        // The right secret but no address: the frontend server's own bucket.
        Assert.Equal(ClientAddress.FrontendServer, ClientAddress.For(Request(key: "s3cret"), "s3cret", 0));
    }

    [Fact]
    public void Direct_calls_read_forwarded_for_from_the_right_only_when_hops_are_set()
    {
        const string header = "6.6.6.6, 203.0.113.7:51234";
        Assert.Equal("direct:10.0.0.9", ClientAddress.For(Request(header), null, 0));
        Assert.Equal("direct:203.0.113.7", ClientAddress.For(Request(header), null, 1));
        Assert.Equal("direct:6.6.6.6", ClientAddress.For(Request(header), null, 2));
        // Shorter than the hops: fall back to the connection address.
        Assert.Equal("direct:10.0.0.9", ClientAddress.For(Request("203.0.113.7"), null, 2));
    }

    [Theory]
    [InlineData("203.0.113.7:443", "203.0.113.7")]
    [InlineData("[2001:db8::1]:443", "2001:db8::1")]
    [InlineData("2001:db8::1", "2001:db8::1")]
    [InlineData("203.0.113.7", "203.0.113.7")]
    public void Ports_are_dropped(string entry, string expected) =>
        Assert.Equal(expected, ClientAddress.WithoutPort(entry));
}
