using System.Net;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Novira.Backend.Endpoints;
using Novira.Backend.Models;
using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Tests.Integration;

// G6 notification emails (EmailNotifier): an email goes out alongside the
// in-app message, carries a signed unsubscribe link and the List-Unsubscribe
// headers, and stops once the user turns that type off.
[Collection(ApiCollection.Name)]
public class NotificationEmailApiTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private static readonly DateTime Now = DateTime.UtcNow;

    // Notification emails only (they carry List-Unsubscribe); the sign-in
    // email from SignUpAsync has none.
    private List<FakeEmail> EmailsTo(TestUser user) =>
        Factory.Services.GetRequiredService<FakeEmailOutbox>().For(user.Email).Where(m => m.Headers?.ContainsKey("List-Unsubscribe") == true).ToList();

    // Sign-up week over, profile filled in, trial long gone (no win-back), so
    // only the rule under test is due.
    private async Task<TestUser> SettledUserAsync(EmailCategory optOut = EmailCategory.None)
    {
        var user = await SignUpAsync();
        await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s
            .SetProperty(u => u.WelcomedAt, Now.AddDays(-60))
            .SetProperty(u => u.CreatedAt, Now.AddDays(-60))
            .SetProperty(u => u.ProfileUpdatedAt, Now.AddDays(-60))
            .SetProperty(u => u.TrialEndsAt, Now.AddDays(-46))
            .SetProperty(u => u.EmailOptOut, optOut)));
        return user;
    }

    private Task AddBronzeAsync(Guid userId, DateTime expiresAt) =>
        WithDbAsync(async db =>
        {
            db.Purchases.Add(new Purchase
            {
                UserId = userId, Tier = PurchaseTier.Tier1, AmountEur = 5,
                StripeSessionId = $"cs_test_it_{Guid.NewGuid():N}", Status = PurchaseStatus.Paid,
                CreatedAt = expiresAt.AddDays(-30), ExpiresAt = expiresAt,
            });
            await db.SaveChangesAsync();
        });

    private async Task<ReminderRunResult> RunRemindersAsync(Guid userId, DateTime at)
    {
        using var scope = Factory.Services.CreateScope();
        return await scope.ServiceProvider.GetRequiredService<ReminderService>().RunAsync(at, onlyUserId: userId, dryRun: false);
    }

    private static string TokenFrom(FakeEmail mail) =>
        WebUtility.UrlDecode(Regex.Match(mail.Headers!["List-Unsubscribe"], "token=([^&>]+)").Groups[1].Value);

    [TestDbFact]
    public async Task Access_ending_soon_sends_one_email_with_unsubscribe_headers()
    {
        var user = await SettledUserAsync();
        await AddBronzeAsync(user.Id, Now.AddDays(3));

        Assert.Equal(1, (await RunRemindersAsync(user.Id, Now)).Sent);
        var mail = Assert.Single(EmailsTo(user));
        Assert.Equal("Your NOVIRA plan ends soon", mail.Subject);
        Assert.Equal("List-Unsubscribe=One-Click", mail.Headers!["List-Unsubscribe-Post"]);
        Assert.Contains("/api/email-preferences/one-click?token=", mail.Headers["List-Unsubscribe"]);
        Assert.Contains("type=AccessExpiry", mail.Headers["List-Unsubscribe"]);
        Assert.Contains("/email-preferences?token=", mail.Html);

        // A second run the same day sends nothing new.
        Assert.Equal(0, (await RunRemindersAsync(user.Id, Now)).Sent);
        Assert.Single(EmailsTo(user));
    }

    [TestDbFact]
    public async Task An_opted_out_type_still_gets_the_in_app_message_but_no_email()
    {
        var user = await SettledUserAsync(EmailCategory.AccessExpiry);
        await AddBronzeAsync(user.Id, Now.AddDays(-2));

        Assert.Equal(1, (await RunRemindersAsync(user.Id, Now)).Sent);
        Assert.Empty(EmailsTo(user));
    }

    [TestDbFact]
    public async Task The_last_day_reminder_stays_in_app_only()
    {
        var user = await SettledUserAsync();
        await AddBronzeAsync(user.Id, Now.AddHours(12));

        Assert.Equal(1, (await RunRemindersAsync(user.Id, Now)).Sent);
        Assert.Empty(EmailsTo(user));
    }

    [TestDbFact]
    public async Task Weekly_digest_email_gives_the_count_and_nothing_else()
    {
        var user = await SettledUserAsync();
        await AddBronzeAsync(user.Id, Now.AddDays(20));
        var listing = await CreateListingAsync();
        Assert.Equal(HttpStatusCode.OK, (await SetListingStatusAsync(listing, "Approved")).StatusCode);

        // The next Monday (today if it's Monday), late in the day.
        var monday = Now.Date.AddDays((8 - (int)Now.DayOfWeek) % 7).AddHours(23).AddMinutes(30);
        Assert.Equal(1, (await RunRemindersAsync(user.Id, DateTime.SpecifyKind(monday, DateTimeKind.Utc))).Sent);
        var mail = Assert.Single(EmailsTo(user));
        Assert.Equal("1 new match on NOVIRA this week", mail.Subject);
        Assert.Contains("type=WeeklyDigest", mail.Headers!["List-Unsubscribe"]);
    }

    [TestDbFact]
    public async Task Delivering_a_cv_sends_one_email_for_both_documents()
    {
        var listing = await CreateListingAsync();
        var user = await SignUpAsync();
        await PayAsync(user, "Tier2");
        var created = await UserAsync(user, HttpMethod.Post, "/cv-requests", new { opportunityId = listing });
        var requestId = (await ReadJsonAsync(created))["id"]!.GetValue<Guid>();
        var intake = await UserAsync(user, HttpMethod.Put, "/intake", new
        {
            summary = "Test summary", experience = Array.Empty<object>(), education = Array.Empty<object>(), drivingLicence = false,
        });
        Assert.True(intake.IsSuccessStatusCode, $"intake returned {(int)intake.StatusCode}: {await intake.Content.ReadAsStringAsync()}");

        var generate = await AdminAsync(HttpMethod.Post, $"/admin/cv-requests/{requestId}/generate");
        Assert.True(generate.IsSuccessStatusCode, $"generate returned {(int)generate.StatusCode}: {await generate.Content.ReadAsStringAsync()}");
        var deliver = await AdminAsync(HttpMethod.Post, $"/admin/cv-requests/{requestId}/deliver");
        Assert.True(deliver.IsSuccessStatusCode, $"deliver returned {(int)deliver.StatusCode}: {await deliver.Content.ReadAsStringAsync()}");

        var mail = Assert.Single(EmailsTo(user), m => m.Subject == "Your document from NOVIRA is ready");
        Assert.Contains("type=CvDelivered", mail.Headers!["List-Unsubscribe"]);
        Assert.DoesNotContain("CV -", mail.Html); // no document or listing names in the email
    }

    [TestDbFact]
    public async Task A_payment_that_cant_be_recorded_sends_one_payment_email()
    {
        var user = await SignUpAsync();
        await PayAsync(user, "Tier2");
        // Bronze while already on Silver: paid, but not recorded (RejectAsync).
        var sessionId = RegisterPaidSession(user, "Tier1");
        try
        {
            var redirect = await UserAsync(user, HttpMethod.Post, "/purchases/verify-session", new { tier = "Tier1", sessionId });
            Assert.False(redirect.IsSuccessStatusCode);
            await UserAsync(user, HttpMethod.Post, "/purchases/verify-session", new { tier = "Tier1", sessionId }); // a retry

            var mail = Assert.Single(EmailsTo(user));
            Assert.Equal("About your NOVIRA payment", mail.Subject);
            Assert.Contains("type=PaymentProblem", mail.Headers!["List-Unsubscribe"]);
            Assert.DoesNotContain("Tier", mail.Html); // no plan names or amounts
            Assert.DoesNotContain("€", mail.Html);
        }
        finally
        {
            await WithDbAsync(db => db.UnrecordedPayments.Where(u => u.StripeSessionId == sessionId).ExecuteDeleteAsync());
        }
    }

    [TestDbFact]
    public async Task The_link_from_an_email_reads_and_changes_only_that_users_settings()
    {
        var user = await SettledUserAsync();
        await AddBronzeAsync(user.Id, Now.AddDays(3));
        await RunRemindersAsync(user.Id, Now);
        var token = TokenFrom(Assert.Single(EmailsTo(user)));

        var read = await ReadJsonAsync(await Client.GetAsync($"/email-preferences?token={Uri.EscapeDataString(token)}"));
        Assert.Equal(EmailPreferencesEndpoints.Mask(user.Email), read["email"]!.GetValue<string>());
        Assert.Empty(read["off"]!.AsArray());

        var oneClick = await Client.PostAsync($"/email-preferences/one-click?token={Uri.EscapeDataString(token)}&type=AccessExpiry", null);
        Assert.Equal(HttpStatusCode.OK, oneClick.StatusCode);
        Assert.Equal(EmailCategory.AccessExpiry, await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).Select(u => u.EmailOptOut).SingleAsync()));

        var put = await SendAsync(HttpMethod.Put, "/email-preferences", new { token, off = new[] { "WeeklyDigest", "PaymentProblem" } });
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        Assert.Equal(EmailCategory.WeeklyDigest | EmailCategory.PaymentProblem,
            await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).Select(u => u.EmailOptOut).SingleAsync()));

        var unknown = await SendAsync(HttpMethod.Put, "/email-preferences", new { token, off = new[] { "Marketing" } });
        Assert.Equal(HttpStatusCode.BadRequest, unknown.StatusCode);
    }

    [TestDbFact]
    public async Task A_forged_or_changed_token_is_refused()
    {
        var user = await SignUpAsync();
        var token = Factory.Services.GetRequiredService<EmailPreferenceTokens>().Create(user.Id);
        var changed = token[..^4] + (token.EndsWith("AAAA") ? "BBBB" : "AAAA");

        foreach (var bad in new[] { "not-a-token", changed, user.Id.ToString("N") })
        {
            var response = await Client.GetAsync($"/email-preferences?token={Uri.EscapeDataString(bad)}");
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Contains("not valid", await MessageAsync(response));
            Assert.Equal(HttpStatusCode.BadRequest,
                (await Client.PostAsync($"/email-preferences/one-click?token={Uri.EscapeDataString(bad)}&type=WeeklyDigest", null)).StatusCode);
        }
        Assert.Equal(EmailCategory.None, await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).Select(u => u.EmailOptOut).SingleAsync()));
    }

    [TestDbFact]
    public async Task Signed_in_users_change_their_settings_on_the_account_page()
    {
        var user = await SignUpAsync();
        var initial = await ReadJsonAsync(await UserAsync(user, HttpMethod.Get, "/account/email-preferences"));
        Assert.Equal(user.Email, initial["email"]!.GetValue<string>());

        var put = await UserAsync(user, HttpMethod.Put, "/account/email-preferences", new { off = new[] { "CvDelivered" } });
        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        Assert.Equal("CvDelivered", Assert.Single((await ReadJsonAsync(put))["off"]!.AsArray())!.GetValue<string>());

        Assert.Equal(HttpStatusCode.Unauthorized,
            (await SendAsync(HttpMethod.Get, "/account/email-preferences", null)).StatusCode);
    }
}

public class NotificationEmailTemplateTests
{
    [Fact]
    public void The_email_html_encodes_its_text_and_always_has_the_unsubscribe_link()
    {
        var html = EmailNotifier.BuildHtml(
            new EmailText("s", "<b>line</b> & more", "Open", "/account"),
            "https://novira.example/account", "https://novira.example/email-preferences?token=a&type=WeeklyDigest");

        Assert.Contains("&lt;b&gt;line&lt;/b&gt; &amp; more", html);
        Assert.Contains("href=\"https://novira.example/email-preferences?token=a&amp;type=WeeklyDigest\"", html);
        Assert.Contains("Unsubscribe", html);
    }

    [Fact]
    public void Digest_subject_counts_matches_and_masks_show_only_the_first_letter()
    {
        Assert.Equal("1 new match on NOVIRA this week", MessageTemplates.EmailWeeklyDigest(1).Subject);
        Assert.Equal("3 new matches on NOVIRA this week", MessageTemplates.EmailWeeklyDigest(3).Subject);
        Assert.Equal("a•••@example.com", EmailPreferencesEndpoints.Mask("alex@example.com"));
        Assert.Equal("•••", EmailPreferencesEndpoints.Mask("no-at-sign"));
    }
}
