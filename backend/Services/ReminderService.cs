using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Endpoints;
using Novira.Backend.Hubs;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record ReminderRunResult(int Sent, List<string> Details);

// Time-based automated messages (docs/engineering/studies/Automated-Messages-Study.md Phase 2, built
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
public class ReminderService(AppDbContext db, IHubContext<MessagesHub> hub, EmailNotifier emailNotifier, ILogger<ReminderService> logger)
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

    // Match follow-ups (docs/engineering/studies/Match-Activity-Study.md §4, step 3). Recorded one
    // SentReminder per match, with the opportunity id in the Kind (e.g.
    // "MatchAnyNews:<id>"), so each match gets each prompt once even though
    // one message can cover several matches. The first three are capped
    // nudges; the deadline reminder isn't (see RunNudgesAsync).
    public const string MatchAnyNews = "MatchAnyNews";
    public const string MatchNoResponse = "MatchNoResponse";
    public const string MatchDidYouApply = "MatchDidYouApply";
    public const string MatchDeadline = "MatchDeadline";
    private const int MaxMatchesPerMessage = 3;
    private static readonly TimeSpan AnyNewsAfter = TimeSpan.FromDays(14);
    private static readonly TimeSpan NoResponseAfter = TimeSpan.FromDays(42);
    private static readonly TimeSpan NoResponseUntil = TimeSpan.FromDays(90);
    private static readonly TimeSpan DidYouApplyAfter = TimeSpan.FromDays(3);
    private static readonly TimeSpan DidYouApplyUntil = TimeSpan.FromDays(14);
    private const int DeadlineWithinDays = 7;
    public const string FundingDeadline = "FundingDeadline";
    private const int FundingDeadlineWithinDays = 14;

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

    // The run's own clock, recorded as SentReminder.SentAt. Identical to the
    // real time in production; under a simulated asOf it keeps the 7-day
    // nudge cap (measured from `now`) testable — with the real clock, a
    // message "sent" on a simulated future date looked weeks old.
    private DateTime runAt = DateTime.UtcNow;

    // onlyUserId/dryRun exist for the admin trigger: a simulated-date test
    // run must never touch other (real) accounts, and a dry run shows what
    // a real run would send without sending or recording anything.
    public async Task<ReminderRunResult> RunAsync(DateTime now, Guid? onlyUserId = null, bool dryRun = false)
    {
        runAt = now;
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
        result = await RunFundingRemindersAsync(now, onlyUserId, dryRun, skipUserIds, result);

        if (result.Sent > 0)
        {
            logger.LogInformation("Reminder run sent {Count} message(s)", result.Sent);
        }
        return result;
    }

    // G16: the user pressed "Remind me" on a funding option. One message per
    // option and deadline, sent when the deadline is FundingDeadlineWithinDays
    // away or closer (not capped: the user asked for it, like MatchDeadline).
    private async Task<ReminderRunResult> RunFundingRemindersAsync(
        DateTime now, Guid? onlyUserId, bool dryRun, HashSet<Guid> skipUserIds, ReminderRunResult result)
    {
        var today = DateOnly.FromDateTime(now);
        var reminders = await db.FundingReminders
            .Where(r => onlyUserId == null || r.UserId == onlyUserId)
            .ToListAsync();

        foreach (var reminder in reminders)
        {
            if (skipUserIds.Contains(reminder.UserId)) continue;
            if (FundingCatalog.Find(reminder.FundingId) is not { } option) continue;
            if (!FundingCatalog.CanRemind(option, today)) continue;
            var deadline = FundingCatalog.NextDeadline(option, today)!.Value;
            if (deadline.DayNumber - today.DayNumber > FundingDeadlineWithinDays) continue;

            var dueAt = DateTime.SpecifyKind(deadline.ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc);
            result = await TrySendAsync(
                reminder.UserId,
                ($"{FundingDeadline}:{option.Id}", dueAt, MessageTemplates.FundingDeadline(option.Name, deadline)),
                dryRun, result);
        }
        return result;
    }

    private async Task<ReminderRunResult> TrySendAsync(
        Guid userId, (string Kind, DateTime DueAt, MessageText Text) due, bool dryRun, ReminderRunResult result,
        int digestCount = 0)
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
        db.SentReminders.Add(new SentReminder { UserId = userId, Kind = kind, DueAt = dueAt, SentAt = runAt });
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

        // G6: an email for the few kinds that need action (EmailNotifier.cs).
        if (EmailFor(kind, digestCount) is { } email)
        {
            await emailNotifier.SendAsync(userId, email.Category, email.Text);
        }

        result.Details.Add($"{kind} -> {userId} (due {dueAt:O}): {text.Subject}");
        return result with { Sent = result.Sent + 1 };
    }

    // Which reminders also go out by email (G6). The last-day reminder stays
    // in-app only, so a plan ending means at most two emails.
    private static (EmailCategory Category, EmailText Text)? EmailFor(string kind, int digestCount) => kind switch
    {
        AccessEndingSoon => (EmailCategory.AccessExpiry, MessageTemplates.EmailAccessEndingSoon()),
        AccessEnded => (EmailCategory.AccessExpiry, MessageTemplates.EmailAccessEnded()),
        Tier3FeeOverdue => (EmailCategory.PaymentProblem, MessageTemplates.EmailPaymentProblem()),
        WeeklyNewMatches => (EmailCategory.WeeklyDigest, MessageTemplates.EmailWeeklyDigest(digestCount)),
        _ => null,
    };

    // A message covering several matches: one SentReminder per match, all
    // saved with the message in one SaveChanges.
    private async Task<ReminderRunResult> TrySendMatchPromptAsync(Guid userId, MatchPrompt prompt, bool dryRun, ReminderRunResult result)
    {
        if (dryRun)
        {
            result.Details.Add($"[dry run] {prompt.Keys[0].Kind.Split(':')[0]} x{prompt.Keys.Count} -> {userId}: {prompt.Text.Subject}");
            return result;
        }

        foreach (var (kind, dueAt) in prompt.Keys)
        {
            db.SentReminders.Add(new SentReminder { UserId = userId, Kind = kind, DueAt = dueAt, SentAt = runAt });
        }
        try
        {
            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, userId, prompt.Text);
        }
        catch (DbUpdateException ex)
        {
            logger.LogWarning(ex, "Match prompt for user {UserId} was already recorded", userId);
            db.ChangeTracker.Clear();
            return result;
        }

        result.Details.Add($"{prompt.Keys[0].Kind.Split(':')[0]} x{prompt.Keys.Count} -> {userId}: {prompt.Text.Subject}");
        return result with { Sent = result.Sent + 1 };
    }

    private record MatchPrompt(List<(string Kind, DateTime DueAt)> Keys, MessageText Text);

    private static bool IsCappedKind(string kind) =>
        NudgeKinds.Contains(kind)
        || kind.StartsWith(MatchAnyNews + ":") || kind.StartsWith(MatchNoResponse + ":") || kind.StartsWith(MatchDidYouApply + ":");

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
            .Where(r => (NudgeKinds.Contains(r.Kind)
                    || r.Kind.StartsWith(MatchAnyNews + ":") || r.Kind.StartsWith(MatchNoResponse + ":")
                    || r.Kind.StartsWith(MatchDidYouApply + ":"))
                && r.SentAt > capSince)
            .Select(r => r.UserId)
            .ToListAsync()).ToHashSet();
        var sentMatchKeys = (await db.SentReminders
            .Where(r => r.Kind.StartsWith("Match") && (onlyUserId == null || r.UserId == onlyUserId))
            .Select(r => new { r.UserId, r.Kind, r.DueAt })
            .ToListAsync())
            .Select(r => (r.UserId, r.Kind, r.DueAt))
            .ToHashSet();
        var activityByUser = (await db.MatchActivities
            .Where(a => onlyUserId == null || a.UserId == onlyUserId)
            .ToListAsync())
            .GroupBy(a => a.UserId)
            .ToDictionary(g => g.Key, g => g.ToList());
        var openedByUser = (await db.MatchInteractions
            .Where(i => i.OpenedSourceCount > 0 && (onlyUserId == null || i.UserId == onlyUserId))
            .ToListAsync())
            .GroupBy(i => i.UserId)
            .ToDictionary(g => g.Key, g => g.ToList());
        var opportunities = await db.Opportunities.Where(o => o.Status == OpportunityStatus.Approved).ToListAsync();
        var reviewedAt = opportunities.ToDictionary(o => o.Id, o => o.ReviewedAt);
        var approvedById = opportunities.ToDictionary(o => o.Id);

        List<MatchResult> NewMatches(User user, DateTime since) => MatchingService.Match(user, opportunities)
            .Where(m => reviewedAt[m.OpportunityId] is { } r && r > since && r <= now)
            .ToList();

        foreach (var user in users)
        {
            var activity = activityByUser.GetValueOrDefault(user.Id) ?? [];
            bool NotSent(string kind, DateTime dueAt) => !sentMatchKeys.Contains((user.Id, kind, dueAt));

            // Saved-match deadlines are not capped: the user saved the match
            // themselves, and holding the reminder back for up to a week
            // (the cap) would make it useless.
            var deadline = PickMatchDeadline(activity, approvedById, now, NotSent);
            if (deadline is not null) result = await TrySendMatchPromptAsync(user.Id, deadline, dryRun, result);

            if (recentlyNudged.Contains(user.Id)) continue;
            var purchases = purchasesByUser.GetValueOrDefault(user.Id) ?? [];
            if (purchases.Any(p => p.Status == PurchaseStatus.Paid && p.CreatedAt > capSince && p.CreatedAt <= now)) continue;

            var nudge = PickProfileReminder(user, now) ?? PickWinBack(user, purchases, now, NewMatches);
            if (nudge is not null)
            {
                result = await TrySendAsync(user.Id, nudge.Value, dryRun, result);
                continue;
            }

            // Follow-ups on the user's own matches come before the weekly
            // digest: they're about something the user is in the middle of.
            var followUp = PickAnyNews(activity, now, NotSent)
                ?? PickNoResponse(activity, now, NotSent)
                ?? PickDidYouApply(activity, openedByUser.GetValueOrDefault(user.Id) ?? [], approvedById, now, NotSent);
            if (followUp is not null)
            {
                result = await TrySendMatchPromptAsync(user.Id, followUp, dryRun, result);
                continue;
            }

            var digest = PickWeeklyDigest(user, purchases, now, NewMatches);
            if (digest is { } d) result = await TrySendAsync(user.Id, (d.Kind, d.DueAt, d.Text), dryRun, result, d.Count);
        }
        return result;
    }

    // "Any news?" — still Applied 14–42 days after the user marked it.
    // Keyed by when the status was set, so a match moved away from Applied
    // and back later gets a fresh check-in.
    private static MatchPrompt? PickAnyNews(List<MatchActivity> activity, DateTime now, Func<string, DateTime, bool> notSent)
    {
        var due = activity
            .Where(a => a.Status == MatchStatus.Applied
                && now - a.StatusChangedAt >= AnyNewsAfter && now - a.StatusChangedAt < NoResponseAfter
                && notSent($"{MatchAnyNews}:{a.OpportunityId}", a.StatusChangedAt))
            .OrderBy(a => a.StatusChangedAt)
            .Take(MaxMatchesPerMessage)
            .ToList();
        return due.Count == 0 ? null : new MatchPrompt(
            due.Select(a => ($"{MatchAnyNews}:{a.OpportunityId}", a.StatusChangedAt)).ToList(),
            MessageTemplates.MatchAnyNews(due.Select(a => (a.OpportunityTitle, a.OpportunityProvider)).ToList()));
    }

    // "Still no answer?" — still Applied 6 weeks on. The 90-day upper bound
    // keeps very old marks from all being nudged at once.
    private static MatchPrompt? PickNoResponse(List<MatchActivity> activity, DateTime now, Func<string, DateTime, bool> notSent)
    {
        var due = activity
            .Where(a => a.Status == MatchStatus.Applied
                && now - a.StatusChangedAt >= NoResponseAfter && now - a.StatusChangedAt <= NoResponseUntil
                && notSent($"{MatchNoResponse}:{a.OpportunityId}", a.StatusChangedAt))
            .OrderBy(a => a.StatusChangedAt)
            .Take(MaxMatchesPerMessage)
            .ToList();
        return due.Count == 0 ? null : new MatchPrompt(
            due.Select(a => ($"{MatchNoResponse}:{a.OpportunityId}", a.StatusChangedAt)).ToList(),
            MessageTemplates.MatchNoResponse(due.Select(a => (a.OpportunityTitle, a.OpportunityProvider)).ToList()));
    }

    // "Did you apply?" — opened the official page 3–14 days ago, no status
    // set, and the opportunity is still live. Once per match ever (keyed by
    // the first time they opened it).
    private static MatchPrompt? PickDidYouApply(
        List<MatchActivity> activity, List<MatchInteraction> opened, Dictionary<Guid, Opportunity> approvedById,
        DateTime now, Func<string, DateTime, bool> notSent)
    {
        var withStatus = activity.Select(a => a.OpportunityId).ToHashSet();
        var due = opened
            .Where(i => !withStatus.Contains(i.OpportunityId) && approvedById.ContainsKey(i.OpportunityId)
                && i.LastOpenedSourceAt is { } last && now - last >= DidYouApplyAfter && now - last <= DidYouApplyUntil
                && notSent($"{MatchDidYouApply}:{i.OpportunityId}", i.FirstOpenedSourceAt!.Value))
            .OrderBy(i => i.LastOpenedSourceAt)
            .Take(MaxMatchesPerMessage)
            .ToList();
        return due.Count == 0 ? null : new MatchPrompt(
            due.Select(i => ($"{MatchDidYouApply}:{i.OpportunityId}", i.FirstOpenedSourceAt!.Value)).ToList(),
            MessageTemplates.MatchDidYouApply(due
                .Select(i => (approvedById[i.OpportunityId].Title, approvedById[i.OpportunityId].Provider)).ToList()));
    }

    // A Saved match whose application deadline is today or within 7 days,
    // and still live. Keyed by the deadline, so a changed deadline gets its
    // own reminder.
    private static MatchPrompt? PickMatchDeadline(
        List<MatchActivity> activity, Dictionary<Guid, Opportunity> approvedById, DateTime now,
        Func<string, DateTime, bool> notSent)
    {
        var today = DateOnly.FromDateTime(now);
        var due = activity
            .Where(a => a.Status == MatchStatus.Saved)
            .Select(a => approvedById.GetValueOrDefault(a.OpportunityId))
            .Where(o => o?.ApplicationDeadline is { } d && d >= today && d.DayNumber - today.DayNumber <= DeadlineWithinDays)
            .Select(o => (Opportunity: o!, DueAt: DateTime.SpecifyKind(o!.ApplicationDeadline!.Value.ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc)))
            .Where(x => notSent($"{MatchDeadline}:{x.Opportunity.Id}", x.DueAt))
            .OrderBy(x => x.DueAt)
            .Take(MaxMatchesPerMessage)
            .ToList();
        return due.Count == 0 ? null : new MatchPrompt(
            due.Select(x => ($"{MatchDeadline}:{x.Opportunity.Id}", x.DueAt)).ToList(),
            MessageTemplates.MatchDeadline(due
                .Select(x => (x.Opportunity.Title, x.Opportunity.Provider, x.Opportunity.ApplicationDeadline!.Value)).ToList()));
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
    private static (string Kind, DateTime DueAt, MessageText Text, int Count)? PickWeeklyDigest(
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
            || (p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Refunded))
            // B3: the free trial shows details like Bronze (uses this
            // service's own clock, not the real now).
            || EffectiveTierCalculator.IsTrialActive(user.TrialEndsAt, now);
        var monday = DateTime.SpecifyKind(now.Date, DateTimeKind.Utc);
        return (WeeklyNewMatches, monday,
            MessageTemplates.WeeklyNewMatches(matches.Select(m => (m.Title, m.Provider)).ToList(), detailsUnlocked),
            matches.Count);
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
                // Same hourly tick, own scope-level service: the match-history
                // retention (MatchHistoryRetentionService). A no-op query when
                // nothing is due.
                await scope.ServiceProvider.GetRequiredService<MatchHistoryRetentionService>().RunAsync(DateTime.UtcNow);
                // And the inactive-account rule (InactiveAccountService):
                // warns, then deletes, accounts unused for 24 months.
                await scope.ServiceProvider.GetRequiredService<InactiveAccountService>().RunAsync(DateTime.UtcNow);
                // And drop archived billing records past their 8-year period.
                await BillingArchiveService.PurgeExpiredAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), DateTime.UtcNow);
                // And archive training places whose start date has passed.
                var expired = await ExpiredListingArchiver.ArchiveAsync(
                    scope.ServiceProvider.GetRequiredService<AppDbContext>(),
                    scope.ServiceProvider.GetRequiredService<ApprovedOpportunityCache>(),
                    DateTime.UtcNow);
                if (expired > 0)
                {
                    logger.LogInformation("Archived {Count} listings whose start date has passed", expired);
                }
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
