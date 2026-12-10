using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests.Integration;

// Which automatic message a user is due (ReminderService,
// docs/engineering/studies/Automated-Messages-Study.md). ReminderService
// reads the database, so these run on the local test database: each test
// shapes one fresh user's data and asks for a dry run for that user only —
// nothing is sent or recorded, and no other account is looked at.
[Collection(ApiCollection.Name)]
public class ReminderRulesTests(NoviraApiFactory factory) : ApiTestBase(factory)
{
    private static readonly DateTime Now = DateTime.UtcNow;

    private async Task<List<string>> DueKindsAsync(Guid userId, DateTime? at = null)
    {
        using var scope = Factory.Services.CreateScope();
        var service = scope.ServiceProvider.GetRequiredService<ReminderService>();
        var result = await service.RunAsync(at ?? Now, onlyUserId: userId, dryRun: true);
        Assert.Equal(0, result.Sent);
        // "[dry run] AccessEndingSoon -> {id} …" / "[dry run] MatchAnyNews x1 -> {id}: …"
        return result.Details.Select(d => d.Split(' ')[2].Split(':')[0]).ToList();
    }

    // A user whose sign-up week is over and whose profile is filled in, so
    // the profile reminder doesn't get in the way of the rule under test.
    private async Task<TestUser> SettledUserAsync()
    {
        var user = await SignUpAsync();
        await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s
            .SetProperty(u => u.WelcomedAt, Now.AddDays(-30))
            .SetProperty(u => u.CreatedAt, Now.AddDays(-30))
            .SetProperty(u => u.ProfileUpdatedAt, Now.AddDays(-30))
            .SetProperty(u => u.TrialEndsAt, Now.AddDays(-16))));
        return user;
    }

    private Task AddPurchaseAsync(Guid userId, PurchaseTier tier, DateTime expiresAt, DateTime? createdAt = null) =>
        WithDbAsync(async db =>
        {
            db.Purchases.Add(new Purchase
            {
                UserId = userId, Tier = tier, AmountEur = tier == PurchaseTier.Tier1 ? 5 : 20,
                StripeSessionId = $"cs_test_it_{Guid.NewGuid():N}", Status = PurchaseStatus.Paid,
                CreatedAt = createdAt ?? expiresAt.AddDays(-30), ExpiresAt = expiresAt,
            });
            await db.SaveChangesAsync();
        });

    [TestDbFact]
    public async Task Paid_access_ending_in_a_few_days_then_on_the_last_day_then_just_ended()
    {
        var soon = await SettledUserAsync();
        await AddPurchaseAsync(soon.Id, PurchaseTier.Tier1, Now.AddDays(3));
        Assert.Contains(ReminderService.AccessEndingSoon, await DueKindsAsync(soon.Id));

        var lastDay = await SettledUserAsync();
        await AddPurchaseAsync(lastDay.Id, PurchaseTier.Tier2, Now.AddHours(12));
        Assert.Contains(ReminderService.AccessLastDay, await DueKindsAsync(lastDay.Id));

        var ended = await SettledUserAsync();
        await AddPurchaseAsync(ended.Id, PurchaseTier.Tier1, Now.AddDays(-2));
        Assert.Contains(ReminderService.AccessEnded, await DueKindsAsync(ended.Id));
    }

    [TestDbFact]
    public async Task Nothing_is_due_with_plenty_of_time_left_or_long_after_the_end()
    {
        var plenty = await SettledUserAsync();
        await AddPurchaseAsync(plenty.Id, PurchaseTier.Tier1, Now.AddDays(20));
        Assert.Empty(await DueKindsAsync(plenty.Id));

        var longAgo = await SettledUserAsync();
        await AddPurchaseAsync(longAgo.Id, PurchaseTier.Tier1, Now.AddDays(-5));
        Assert.Empty(await DueKindsAsync(longAgo.Id));
    }

    [TestDbFact]
    public async Task The_profile_reminder_comes_once_between_day_3_and_day_14_without_a_profile()
    {
        var user = await SignUpAsync();
        await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s
            .SetProperty(u => u.WelcomedAt, Now.AddDays(-5))
            .SetProperty(u => u.ProfileUpdatedAt, (DateTime?)null)));
        Assert.Equal([ReminderService.ProfileReminder], await DueKindsAsync(user.Id));

        // Too early, too late.
        Assert.Empty(await DueKindsAsync(user.Id, Now.AddDays(-3)));
        Assert.Empty(await DueKindsAsync(user.Id, Now.AddDays(10)));
    }

    [TestDbFact]
    public async Task At_most_one_nudge_a_week_but_a_saved_deadline_still_comes()
    {
        var user = await SignUpAsync();
        var listing = await CreateListingAsync(deadline: DateOnly.FromDateTime(Now).AddDays(5));
        Assert.Equal(System.Net.HttpStatusCode.OK, (await SetListingStatusAsync(listing, "Approved")).StatusCode);
        await WithDbAsync(async db =>
        {
            await db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s
                .SetProperty(u => u.WelcomedAt, Now.AddDays(-5))
                .SetProperty(u => u.ProfileUpdatedAt, (DateTime?)null));
            db.SentReminders.Add(new SentReminder { UserId = user.Id, Kind = ReminderService.WeeklyNewMatches, DueAt = Now.AddDays(-2), SentAt = Now.AddDays(-2) });
            db.MatchActivities.Add(new MatchActivity
            {
                UserId = user.Id, OpportunityId = listing, Status = MatchStatus.Saved,
                OpportunityTitle = "[test] Listing", OpportunityProvider = "[test] Provider", OpportunityPath = OpportunityPath.Ausbildung,
            });
            await db.SaveChangesAsync();
        });

        // The profile reminder is held back by the nudge two days ago; the deadline isn't.
        Assert.Equal([ReminderService.MatchDeadline], await DueKindsAsync(user.Id));
    }

    [TestDbFact]
    public async Task An_application_still_open_after_two_weeks_gets_an_any_news_check_in()
    {
        var user = await SettledUserAsync();
        var listing = await CreateListingAsync();
        await WithDbAsync(async db =>
        {
            db.MatchActivities.Add(new MatchActivity
            {
                UserId = user.Id, OpportunityId = listing, Status = MatchStatus.Applied,
                AppliedAt = Now.AddDays(-20), StatusChangedAt = Now.AddDays(-20),
                OpportunityTitle = "[test] Listing", OpportunityProvider = "[test] Provider", OpportunityPath = OpportunityPath.Ausbildung,
            });
            await db.SaveChangesAsync();
        });

        Assert.Equal([ReminderService.MatchAnyNews], await DueKindsAsync(user.Id));
        // Six weeks on it becomes "still no answer?".
        Assert.Equal([ReminderService.MatchNoResponse], await DueKindsAsync(user.Id, Now.AddDays(25)));
    }

    [TestDbFact]
    public async Task A_payment_this_week_holds_nudges_back()
    {
        var user = await SignUpAsync();
        await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).ExecuteUpdateAsync(s => s
            .SetProperty(u => u.WelcomedAt, Now.AddDays(-5))
            .SetProperty(u => u.ProfileUpdatedAt, (DateTime?)null)));
        await AddPurchaseAsync(user.Id, PurchaseTier.Tier1, Now.AddDays(28), createdAt: Now.AddDays(-2));
        Assert.Empty(await DueKindsAsync(user.Id));
    }

    [TestDbFact]
    public async Task Nobody_waiting_for_account_deletion_gets_anything()
    {
        var user = await SettledUserAsync();
        await AddPurchaseAsync(user.Id, PurchaseTier.Tier1, Now.AddDays(3));
        await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.DeletionScheduledFor, Now.AddDays(7))));
        Assert.Empty(await DueKindsAsync(user.Id));
    }

    [TestDbFact]
    public async Task The_trial_starts_at_the_first_sign_in_and_lasts_14_days()
    {
        var before = DateTime.UtcNow;
        var user = await SignUpAsync();
        var trialEndsAt = await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).Select(u => u.TrialEndsAt).SingleAsync());
        Assert.NotNull(trialEndsAt);
        Assert.InRange(trialEndsAt!.Value, before.AddDays(EffectiveTierCalculator.TrialDays).AddMinutes(-1), DateTime.UtcNow.AddDays(EffectiveTierCalculator.TrialDays).AddMinutes(1));

        // A second sign-in doesn't restart it.
        var entry = await RequestLinkAsync(user.Email);
        Assert.Equal(System.Net.HttpStatusCode.OK, (await VerifyCodeAsync(user.Email, entry.Code)).StatusCode);
        Assert.Equal(trialEndsAt, await WithDbAsync(db => db.Users.Where(u => u.Id == user.Id).Select(u => u.TrialEndsAt).SingleAsync()));
    }
}
