using System.Net;

namespace Novira.Backend.Tests.Integration;

// Silver (Tier2) features must be refused server-side for Free (also during
// the trial, which only opens matches) and Bronze, and allowed for Silver.
[Collection(ApiCollection.Name)]
public class TierGateApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private static readonly object PracticeAnswer = new
    {
        questionId = "about-you",
        answer = "Ich heisse Test und ich moechte eine Ausbildung als Schweisser machen.",
    };

    [TestDbFact]
    public async Task Free_and_Bronze_users_are_refused_Silver_features()
    {
        var listing = await CreateListingAsync();
        var free = await SignUpAsync();
        var bronze = await SignUpAsync();
        await PayAsync(bronze, "Tier1");

        foreach (var user in new[] { free, bronze })
        {
            Assert.Equal(HttpStatusCode.Forbidden,
                (await UserAsync(user, HttpMethod.Post, "/cv-requests", new { opportunityId = listing })).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,
                (await UserAsync(user, HttpMethod.Post, "/intake/submit")).StatusCode);
            var summary = await UserAsync(user, HttpMethod.Post, "/intake/generate-summary");
            Assert.Equal(HttpStatusCode.Forbidden, summary.StatusCode);
            Assert.Contains("Tier 2", await MessageAsync(summary));
            Assert.Equal(HttpStatusCode.Forbidden,
                (await UserAsync(user, HttpMethod.Post, "/interview-practice/feedback", PracticeAnswer)).StatusCode);
        }
    }

    [TestDbFact]
    public async Task Silver_users_get_past_the_tier_gates()
    {
        var listing = await CreateListingAsync();
        var silver = await SignUpAsync();
        await PayAsync(silver, "Tier2");

        var cvRequest = await UserAsync(silver, HttpMethod.Post, "/cv-requests", new { opportunityId = listing });
        Assert.True(cvRequest.IsSuccessStatusCode, $"CV request returned {(int)cvRequest.StatusCode}");

        // Past the tier check; the next rule is "fill in your details first".
        Assert.Equal(HttpStatusCode.BadRequest, (await UserAsync(silver, HttpMethod.Post, "/intake/submit")).StatusCode);

        // Past the tier check; the next rule is "two approved documents".
        var summary = await UserAsync(silver, HttpMethod.Post, "/intake/generate-summary");
        Assert.Equal(HttpStatusCode.Forbidden, summary.StatusCode);
        Assert.Contains("approved documents", await MessageAsync(summary));

        var practice = await UserAsync(silver, HttpMethod.Post, "/interview-practice/feedback", PracticeAnswer);
        Assert.Equal(HttpStatusCode.OK, practice.StatusCode);
        Assert.Contains("[test]", await practice.Content.ReadAsStringAsync()); // the stand-in, not a paid call
    }
}
