using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Tests.Integration;

[Collection(ApiCollection.Name)]
public class AuthApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    [TestDbFact]
    public async Task Sign_in_by_code_sends_the_code_by_email_and_starts_a_session()
    {
        var user = await SignUpAsync();

        var mail = Factory.Services.GetRequiredService<FakeEmailOutbox>().For(user.Email);
        Assert.Contains(mail, m => m.Subject.StartsWith("Your NOVIRA sign-in code"));

        var me = await ReadJsonAsync(await UserAsync(user, HttpMethod.Get, "/auth/me"));
        Assert.Equal(user.Email, me["email"]!.GetValue<string>());
        Assert.Equal("Free", me["effectiveTier"]!.GetValue<string>());
        Assert.NotNull(me["trialEndsAt"]); // B3: first sign-in starts the free trial
    }

    [TestDbFact]
    public async Task Sign_in_link_works_once()
    {
        var email = NewEmail();
        var entry = await RequestLinkAsync(email);
        var token = new Uri(entry.VerifyUrl).Query.Split("token=")[1];

        var first = await Client.PostAsJsonAsync("/auth/verify", new { token });
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        await TrackAsync(email);

        var second = await Client.PostAsJsonAsync("/auth/verify", new { token });
        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
    }

    [TestDbFact]
    public async Task Code_stops_working_after_the_attempt_limit()
    {
        var email = NewEmail();
        var entry = await RequestLinkAsync(email);
        await TrackAsync(email);
        var wrong = ((int.Parse(entry.Code) + 1) % 1_000_000).ToString("D6");

        for (var i = 0; i < SignInCode.MaxAttempts; i++)
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await VerifyCodeAsync(email, wrong)).StatusCode);
        }

        // The right code no longer works on this email…
        Assert.Equal(HttpStatusCode.BadRequest, (await VerifyCodeAsync(email, entry.Code)).StatusCode);

        // …but a new one does.
        var fresh = await RequestLinkAsync(email);
        Assert.Equal(HttpStatusCode.OK, (await VerifyCodeAsync(email, fresh.Code)).StatusCode);
    }

    [TestDbFact]
    public async Task A_wrong_code_then_the_right_one_signs_in()
    {
        var email = NewEmail();
        var entry = await RequestLinkAsync(email);
        await TrackAsync(email);
        var wrong = ((int.Parse(entry.Code) + 1) % 1_000_000).ToString("D6");

        Assert.Equal(HttpStatusCode.BadRequest, (await VerifyCodeAsync(email, wrong)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await VerifyCodeAsync(email, entry.Code)).StatusCode);
    }

    [TestDbFact]
    public async Task Requests_without_a_session_are_refused()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await Client.GetAsync("/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await UserAsync("not-a-real-token", HttpMethod.Get, "/matches")).StatusCode);
    }
}
