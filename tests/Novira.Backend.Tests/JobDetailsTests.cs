using System.Net;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// The listing check (2026-12-06): only a real "not found" counts as gone.
public class JobDetailsTests
{
    private sealed class FakeHandler(HttpStatusCode code, string body) : HttpMessageHandler
    {
        public Uri? LastUri { get; private set; }
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            LastUri = request.RequestUri;
            return Task.FromResult(new HttpResponseMessage(code) { Content = new StringContent(body) });
        }
    }

    private static (BundesagenturJobsucheClient Client, FakeHandler Handler) Make(HttpStatusCode code, string body)
    {
        var handler = new FakeHandler(code, body);
        return (new BundesagenturJobsucheClient(new HttpClient(handler) { BaseAddress = new Uri("https://example.test/") }), handler);
    }

    [Fact]
    public async Task A_live_listing_is_live_and_says_its_training_type()
    {
        var (client, handler) = Make(HttpStatusCode.OK, """{"referenznummer":"19301-963347739-S","ausbildungsart":"DUALES_STUDIUM"}""");
        var result = await client.GetJobDetailsAsync("19301-963347739-S");
        Assert.Equal(JobDetailsStatus.Live, result.Status);
        Assert.Equal("DUALES_STUDIUM", result.Details?.Ausbildungsart);
        // The reference number is sent base64-encoded, as the API expects.
        Assert.EndsWith("/pc/v4/jobdetails/MTkzMDEtOTYzMzQ3NzM5LVM%3D", handler.LastUri!.AbsoluteUri);
    }

    [Fact]
    public async Task A_404_with_the_not_found_code_is_gone()
    {
        var (client, _) = Make(HttpStatusCode.NotFound, """{"messages":[{"code":"STELLENANGEBOT_NICHT_GEFUNDEN"}]}""");
        Assert.Equal(JobDetailsStatus.NotFound, (await client.GetJobDetailsAsync("x")).Status);
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound, "Not Found")]
    [InlineData(HttpStatusCode.InternalServerError, "")]
    [InlineData(HttpStatusCode.Forbidden, "")]
    public async Task Anything_else_is_an_error_not_gone(HttpStatusCode code, string body)
    {
        var (client, _) = Make(code, body);
        Assert.Equal(JobDetailsStatus.Error, (await client.GetJobDetailsAsync("x")).Status);
    }
}
