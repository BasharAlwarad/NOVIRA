using System.Net;
using Microsoft.EntityFrameworkCore;

namespace Novira.Backend.Tests.Integration;

[Collection(ApiCollection.Name)]
public class AccountAndAdminApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    [TestDbFact]
    public async Task Deleting_an_account_moves_its_payments_to_the_billing_archive()
    {
        var user = await SignUpAsync();
        var sessionId = await PayAsync(user, "Tier1");

        Assert.Equal(HttpStatusCode.NoContent, (await AdminAsync(HttpMethod.Delete, $"/admin/users/{user.Id}")).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await UserAsync(user, HttpMethod.Get, "/auth/me")).StatusCode);
        await WithDbAsync(async db =>
        {
            Assert.False(await db.Users.AnyAsync(u => u.Id == user.Id));
            Assert.False(await db.Purchases.AnyAsync(p => p.UserId == user.Id));
            var archived = await db.ArchivedPurchases.SingleAsync(a => a.FormerUserId == user.Id);
            Assert.Equal(sessionId, archived.StripeSessionId);
            Assert.Equal(user.Email, archived.Email);
            Assert.True(archived.RetainUntil > DateTime.UtcNow.AddYears(5)); // kept for the tax retention period
        });
    }

    [TestDbFact]
    public async Task Admin_routes_refuse_requests_without_the_right_key()
    {
        var someId = Guid.NewGuid();
        foreach (var key in new[] { null, "", "wrong-key" })
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await AdminAsync(HttpMethod.Get, "/admin/opportunities", key: key)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await AdminAsync(HttpMethod.Post, "/admin/opportunities",
                new { title = "x", provider = "y", path = "Ausbildung" }, key: key)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await AdminAsync(HttpMethod.Delete, $"/admin/users/{someId}", key: key)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await AdminAsync(HttpMethod.Get, "/dev/fake-email?to=a@example.com", key: key)).StatusCode);
        }

        Assert.Equal(HttpStatusCode.OK, (await AdminAsync(HttpMethod.Get, "/admin/opportunities")).StatusCode);
    }

    [TestDbFact]
    public async Task A_user_session_is_not_an_admin_key()
    {
        var user = await SignUpAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await UserAsync(user, HttpMethod.Get, "/admin/opportunities")).StatusCode);
    }
}
