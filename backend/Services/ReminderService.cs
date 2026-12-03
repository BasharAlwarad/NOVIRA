using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Endpoints;
using Novira.Backend.Hubs;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record ReminderRunResult(int Sent, List<string> Details);

// Time-based automated messages (Automated-Messages-Study.md Phase 2, built
// 2026-12-03): Bronze/Silver access ending (E1 7 days before, E2 last day,
// E3 just ended) and Gold monthly fee overdue (D5). In-app only — the
// founder's decision: email is kept for the few genuinely critical things.
//
// Runs hourly from ReminderBackgroundService, but every reminder is sent at
// most once: SentReminder's unique (UserId, Kind, DueAt) index records what
// already went out. The windows below are "send the one that fits now", so
// if the backend was down for days it catches up with the single right
// reminder rather than a burst of stale ones (E1 is skipped once only a day
// is left; E3 only within 3 days of the end; D5 only within 30).
//
// `now` is a parameter (not DateTime.UtcNow inside) so the dev-only
// POST /admin/reminders/run?asOf=... can simulate a future date for
// verification — which is also why this doesn't reuse
// EffectiveTierCalculator, whose clock is fixed to the real now.
public class ReminderService(AppDbContext db, IHubContext<MessagesHub> hub, ILogger<ReminderService> logger)
{
    public const string AccessEndingSoon = "AccessEndingSoon";   // E1
    public const string AccessLastDay = "AccessLastDay";         // E2
    public const string AccessEnded = "AccessEnded";             // E3
    public const string Tier3FeeOverdue = "Tier3FeeOverdue";     // D5

    // Phase 3 nudges — capped (see NudgeCap), unlike everything above.
    public const string ProfileReminder = "ProfileReminder";     // A3
    public const string WinBack = "WinBack";                     // E4
    public const string WeeklyNewMatches = "WeeklyNewMatches";   // I1
    private static readonly string[] NudgeKinds = [ProfileReminder, WinBack, WeeklyNewMatches];

    // Study §3 rule 7: at most one nudge per user per 7 days, and none in a
    // week with a payment (transactional messages are never capped).
    private static readonly TimeSpan NudgeCap = TimeSpan.FromDays(7);
    private static readonly TimeSpan ProfileReminderAfter = TimeSpan.FromDays(3);
    private static readonly TimeSpan ProfileReminderUntil = TimeSpan.FromDays(14);
    private static readonly TimeSpan WinBackAfter = TimeSpan.FromDays(14);
    private static readonly TimeSpan WinBackUntil = TimeSpan.FromDays(21);
    private static readonly TimeSpan DigestPeriod = TimeSpan.FromDays(7);

    private static readonly TimeSpan EndingSoonWindow = TimeSpan.FromDays(7);
    private static readonly TimeSpan LastDayWindow = TimeSpan.FromDays(1);
    private static readonly TimeSpan EndedWindow = TimeSpan.FromDays(3);
    private static readonly TimeSpan OverdueWindow = TimeSpan.FromDays(30);

    // onlyUserId/dryRun exist for the admin trigger: a simulated-date test
    // run must never touch other (real) accounts, and a dry run shows what
    // a real run would send without sending or recording anything.
    public async Task<ReminderRunResult> RunAsync(DateTime now, Guid? onlyUserId = null, bool dryRun = false)
    {
        var result = new ReminderRunResult(0, []);

        var purchasesByUser = (await db.Purchases.Where(p => p.Status == PurchaseStatus.Paid || p.Tier == PurchaseTier.Tier3).ToListAsync())
            .GroupBy(p => p.UserId)
            .ToDictionary(g => g.Key, g => g.ToList());
        var tier3Cases = await db.Tier3Cases.ToDictionaryAsync(c => c.UserId);
        var skipUserIds = (await db.Users
            .Where(u => u.DeletionScheduledFor != null)
            .Select(u => u.Id)
            .ToListAsync()).ToHashSet();

        foreach (var (userId, purchases) in purchasesByUser)
        {
            if (skipUserIds.Contains(userId)) continue;
            if (onlyUserId is not null && userId != onlyUserId) continue;

            var due = PickAccessReminder(purchases, now) ?? PickOverdueReminder(purchases, tier3Cases.GetValueOrDefault(userId), now);
            if (due is not null) result = await TrySendAsync(userId, due.Value, dryRun, result);
        }

        result = await RunNudgesAsync(now, onlyUserId, dryRun, purchasesByUser, result);

        if (result.Sent > 0)
        {
            logger.LogInformation("Reminder run sent {Count} message(s)", result.Sent);
        }
        return result;
    }

    private async Task<ReminderRunResult> TrySendAsync(
        Guid userId, (string Kind, DateTime DueAt, MessageText Text) due, bool dryRun, ReminderRunResult result)
    {
        var (kind, dueAt, text) = due;
        var alreadySent = await db.SentReminders.AnyAsync(r => r.UserId == userId && r.Kind == kind && r.DueAt == dueAt);
        if (alreadySent) return result;

        if (dryRun)
        {
            result.Details.Add($"[dry run] {kind} -> {userId} (due {dueAt:O}): {text.Subject}");
            return result;
        }

        // Added to the context before the message, so CreateAdminMessageAsync's
        // own SaveChangesAsync persists both together.
        db.SentReminders.Add(new SentReminder { UserId = userId, Kind = kind, DueAt = dueAt });
        try
        {
            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, userId, text);
        }
        catch (DbUpdateException ex)
        {
            // Lost a race with a concurrent run — the other run sent it.
            logger.LogWarning(ex, "Reminder {Kind} for user {UserId} was already recorded", kind, userId);
            db.ChangeTracker.Clear();
            return result;
        }

        result.Details.Add($"{kind} -> {userId} (due {dueAt:O}): {text.Subject}");
        return result with { Sent = result.Sent + 1 };
    }

    // ---- Phase 3 nudges (A3 profile reminder, E4 win-back, I1 digest) ----
    // At most one per user per run, in that priority order, and only when
    // the user hasn't had a nudge or made a payment in the last 7 days.
    // "New match" = an Approved opportunity whose ReviewedAt (approval time)
    // falls in the period and that MatchingService matches to the profile —
    // the same rules /matches uses, so the numbers agree with that page.
    private async Task<ReminderRunResult> RunNudgesAsync(
        DateTime now, Guid? onlyUserId, bool dryRun, Dictionary<Guid, List<Purchase>> purchasesByUser, ReminderRunResult result)
    {
        var users = await db.Users
            .Where(u => u.DeletionScheduledFor == null && (onlyUserId == null || u.Id == onlyUserId))
            .ToListAsync();
        var capSince = now - NudgeCap;
        var recentlyNudged = (await db.SentReminders
            .Where(r => NudgeKinds.Contains(r.Kind) && r.SentAt > capSince)
            .Select(r => r.UserId)
            .ToListAsync()).ToHashSet();
        var opportunities = await db.Opportunities.Where(o => o.Status == OpportunityStatus.Approved).ToListAsync();
        var reviewedAt = opportunities.ToDictionary(o => o.Id, o => o.ReviewedAt);

        List<MatchResult> NewMatches(User user, DateTime since) => MatchingService.Match(user, opportunities)
            .Where(m => reviewedAt[m.OpportunityId] is { } r && r > since && r <= now)
            .ToList();

        foreach (var user in users)
        {
            if (recentlyNudged.Contains(user.Id)) continue;
            var purchases = purchasesByUser.GetValueOrDefault(user.Id) ?? [];
            if (purchases.Any(p => p.Status == PurchaseStatus.Paid && p.CreatedAt > capSince && p.CreatedAt <= now)) continue;

            var nudge = PickProfileReminder(user, now)
                ?? PickWinBack(user, purchases, now, NewMatches)
                ?? PickWeeklyDigest(user, purchases, now, NewMatches);
            if (nudge is not null) result = await TrySendAsync(user.Id, nudge.Value, dryRun, result);
        }
        return result;
    }

    // A3 — once, between 3 and 14 days after the first sign-in (the upper
    // bound keeps long-dormant accounts from all getting it at deploy time).
    private static (string, DateTime, MessageText)? PickProfileReminder(User user, DateTime now)
    {
        if (user.ProfileUpdatedAt is not null || user.WelcomedAt is not { } welcomedAt) return null;
        var since = now - welcomedAt;
        if (since < ProfileReminderAfter || since > ProfileReminderUntil) return null;
        return (ProfileReminder, welcomedAt, MessageTemplates.ProfileReminder());
    }

    // E4 — once per lapse, 14–21 days after Bronze/Silver ended with
    // nothing active since, and only if real new matches appeared since.
    private static (string, DateTime, MessageText)? PickWinBack(
        User user, List<Purchase> purchases, DateTime now, Func<User, DateTime, List<MatchResult>> newMatches)
    {
        if (user.ProfileUpdatedAt is null || purchases.Any(p => p.Tier == PurchaseTier.Tier3)) return null;
        if (purchases.Any(p => Active(p, PurchaseTier.Tier1, now) || Active(p, PurchaseTier.Tier2, now))) return null;

        var lapsedAt = purchases
            .Where(p => (p.Tier is PurchaseTier.Tier1 or PurchaseTier.Tier2) && p.Status == PurchaseStatus.Paid && p.ExpiresAt <= now)
            .Select(p => p.ExpiresAt)
            .Max();
        if (lapsedAt is not { } ended) return null;
        var since = now - ended;
        if (since < WinBackAfter || since > WinBackUntil) return null;

        var count = newMatches(user, ended).Count;
        return count == 0 ? null : (WinBack, ended, MessageTemplates.WinBack(count));
    }

    // I1 — Mondays (UTC) only, so a week's approvals arrive as one message
    // rather than one per approval batch; keyed by the Monday's date.
    private static (string, DateTime, MessageText)? PickWeeklyDigest(
        User user, List<Purchase> purchases, DateTime now, Func<User, DateTime, List<MatchResult>> newMatches)
    {
        if (now.DayOfWeek != DayOfWeek.Monday || user.ProfileUpdatedAt is null) return null;

        // Anything approved before they signed up was already there when
        // they first looked — not "new" to them.
        var since = now - DigestPeriod > user.CreatedAt ? now - DigestPeriod : user.CreatedAt;
        var matches = newMatches(user, since);
        if (matches.Count == 0) return null;

        var detailsUnlocked = purchases.Any(p =>
            Active(p, PurchaseTier.Tier1, now) || Active(p, PurchaseTier.Tier2, now) || Active(p, PurchaseTier.Tier3, now)
            || (p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Refunded));
        var monday = DateTime.SpecifyKind(now.Date, DateTimeKind.Utc);
        return (WeeklyNewMatches, monday,
            MessageTemplates.WeeklyNewMatches(matches.Select(m => (m.Title, m.Provider)).ToList(), detailsUnlocked));
    }

    private static bool Active(Purchase p, PurchaseTier tier, DateTime now) =>
        p.Tier == tier && p.Status == PurchaseStatus.Paid && (p.ExpiresAt is null || p.ExpiresAt > now);

    // E1/E2/E3. Gold users (anyone with a Tier3 purchase, active or lapsed)
    // are skipped: their payment rhythm is the case's monthly fee, covered
    // by D5, and a refunded Tier3 keeps Tier1 access for good — telling
    // them their Bronze "ended" would be wrong.
    private static (string, DateTime, MessageText)? PickAccessReminder(List<Purchase> purchases, DateTime now)
    {
        if (purchases.Any(p => p.Tier == PurchaseTier.Tier3)) return null;

        PurchaseTier? top = purchases.Any(p => Active(p, PurchaseTier.Tier2, now)) ? PurchaseTier.Tier2
            : purchases.Any(p => Active(p, PurchaseTier.Tier1, now)) ? PurchaseTier.Tier1
            : null;

        if (top is { } tier)
        {
            var active = purchases.Where(p => Active(p, tier, now)).ToList();
            // Grandfathered pre-monthly purchases never expire — nothing to remind.
            if (active.Any(p => p.ExpiresAt is null)) return null;

            var endsAt = active.Max(p => p.ExpiresAt!.Value);
            var remaining = endsAt - now;
            if (remaining <= LastDayWindow) return (AccessLastDay, endsAt, MessageTemplates.AccessLastDay(tier));
            if (remaining <= EndingSoonWindow) return (AccessEndingSoon, endsAt, MessageTemplates.AccessEndingSoon(tier, endsAt));
            return null;
        }

        // Nothing active: did a Bronze/Silver month end within the last few days?
        var lapsed = purchases
            .Where(p => (p.Tier is PurchaseTier.Tier1 or PurchaseTier.Tier2) && p.Status == PurchaseStatus.Paid && p.ExpiresAt <= now)
            .OrderByDescending(p => p.ExpiresAt)
            .ThenByDescending(p => p.Tier)
            .FirstOrDefault();
        if (lapsed is null || now - lapsed.ExpiresAt!.Value > EndedWindow) return null;

        return (AccessEnded, lapsed.ExpiresAt.Value, MessageTemplates.AccessEnded(lapsed.Tier));
    }

    // D5 — same rule the account page uses for its "overdue — pay" prompt
    // (Tier3PricingCalculator.IsPaymentOverdue), keyed by the date the last
    // paid month ended so each missed month gets one reminder.
    private static (string, DateTime, MessageText)? PickOverdueReminder(List<Purchase> purchases, Tier3Case? tier3Case, DateTime now)
    {
        if (tier3Case is null) return null;

        var monthly = purchases
            .Where(p => p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Paid && p.ExpiresAt is not null
                && p.ExpiresAt > p.CreatedAt) // excludes the one-off success-fee row (ExpiresAt before CreatedAt)
            .ToList();
        var hasActive = monthly.Any(p => p.ExpiresAt > now);
        if (!Tier3PricingCalculator.IsPaymentOverdue(tier3Case.Status, tier3Case.SignedAt is not null, hasActive)) return null;
        if (monthly.Count == 0) return null;

        var dueSince = monthly.Max(p => p.ExpiresAt!.Value);
        if (now - dueSince > OverdueWindow) return null;

        return (Tier3FeeOverdue, dueSince, MessageTemplates.Tier3FeeOverdue(dueSince));
    }
}

// Hourly trigger for ReminderService — the app's first background job.
// In-process (no external scheduler), which is fine for a single backend
// instance; SentReminder's unique index keeps it correct even if two ever
// overlap.
public class ReminderBackgroundService(
    IServiceScopeFactory scopeFactory, IConfiguration configuration, ILogger<ReminderBackgroundService> logger)
    : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Short delay so startup (migrations, first requests) isn't competing with it.
        try { await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken); }
        catch (OperationCanceledException) { return; }

        if (!configuration.GetValue("Reminders:Enabled", true))
        {
            logger.LogInformation("Reminders:Enabled is false — the hourly reminder job is off");
            return;
        }

        using var timer = new PeriodicTimer(Interval);
        do
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                await scope.ServiceProvider.GetRequiredService<ReminderService>().RunAsync(DateTime.UtcNow);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Reminder run failed; will retry next interval");
            }
        }
        while (await SafeWaitAsync(timer, stoppingToken));
    }

    private static async Task<bool> SafeWaitAsync(PeriodicTimer timer, CancellationToken token)
    {
        try { return await timer.WaitForNextTickAsync(token); }
        catch (OperationCanceledException) { return false; }
    }
}
