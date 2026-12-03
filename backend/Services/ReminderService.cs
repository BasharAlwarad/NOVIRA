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
            if (due is null) continue;

            var (kind, dueAt, text) = due.Value;
            var alreadySent = await db.SentReminders.AnyAsync(r => r.UserId == userId && r.Kind == kind && r.DueAt == dueAt);
            if (alreadySent) continue;

            if (dryRun)
            {
                result.Details.Add($"[dry run] {kind} -> {userId} (due {dueAt:O}): {text.Subject}");
                continue;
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
                continue;
            }

            result.Details.Add($"{kind} -> {userId} (due {dueAt:O}): {text.Subject}");
            result = result with { Sent = result.Sent + 1 };
        }

        if (result.Sent > 0)
        {
            logger.LogInformation("Reminder run sent {Count} message(s)", result.Sent);
        }
        return result;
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
