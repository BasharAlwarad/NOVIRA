using System.Net;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record InactiveAccountRunResult(int Warned, int WarningFailed, int Deleted, int SkippedPaid, bool DryRun, List<string> Details);

// The inactive-account rule (decided 2026-12-04; GDPR storage limitation,
// Art. 5(1)(e)). GDPR sets no fixed period; the common practice found when
// researching this is 12–24 months of inactivity, at least one warning email,
// then a grace period. NOVIRA's rule:
// - "Inactive" = no signed-in use of the app (User.LastActiveAt, written by
//   SessionAuthFilter) for InactiveAccounts:Months (default 24); an email
//   captured on /leads that never signed in counts from CreatedAt.
// - A warning email goes out 30 days before deletion. Only a warning that
//   was actually sent counts: if the email fails, the account is never
//   deleted, and the run retries the warning next time.
// - Deletion happens only once the warning is at least 30 days old and the
//   user still hasn't been active since. Any sign-in clears the warning.
// - Deleted through AccountDeletionHelper like every other deletion, with an
//   AccountDeletionLog entry ("why did they leave" → inactivity).
// - Skipped entirely: accounts pending a user-requested deletion (that flow
//   handles them), and any account with a Purchase row. Account deletion
//   cascades to Purchases, while German law keeps billing records for 8
//   years (§147 AO / §14b UStG); until payment records are kept apart from
//   the account (tracked in CLAUDE.md), paying users are never auto-deleted.
// - At most MaxDeletionsPerRun per run, so a bug or a clock problem can't
//   wipe the user base in one go.
public class InactiveAccountService(
    AppDbContext db,
    ResendEmailService email,
    AzureBlobStorageService storage,
    IConfiguration configuration,
    ILogger<InactiveAccountService> logger)
{
    public const int DefaultMonths = 24;
    public static readonly TimeSpan WarningNotice = TimeSpan.FromDays(30);
    private const int MaxDeletionsPerRun = 25;
    public const string DeletionReason = "Automatic: no activity for the inactivity period";

    public async Task<InactiveAccountRunResult> RunAsync(DateTime now, bool dryRun = false)
    {
        var months = configuration.GetValue("InactiveAccounts:Months", DefaultMonths);
        var inactiveSince = now.AddMonths(-months);
        var warnFrom = inactiveSince + WarningNotice; // warn 30 days before the deadline
        var details = new List<string>();
        int warned = 0, warningFailed = 0, deleted = 0;

        var paidUserIds = (await db.Purchases.Select(p => p.UserId).Distinct().ToListAsync()).ToHashSet();

        var candidates = await db.Users
            .Where(u => u.DeletionScheduledFor == null && (u.LastActiveAt ?? u.CreatedAt) < warnFrom)
            .ToListAsync();
        var skippedPaid = candidates.Count(u => paidUserIds.Contains(u.Id));

        foreach (var user in candidates.Where(u => !paidUserIds.Contains(u.Id)))
        {
            var lastActive = user.LastActiveAt ?? user.CreatedAt;

            if (user.InactivityWarnedAt is { } warnedAt)
            {
                var due = lastActive < inactiveSince && now - warnedAt >= WarningNotice && lastActive < warnedAt;
                if (!due) continue;
                if (deleted >= MaxDeletionsPerRun)
                {
                    details.Add($"cap reached — {user.Id} left for the next run");
                    continue;
                }

                details.Add($"{(dryRun ? "[dry run] " : "")}delete {user.Id} (last active {lastActive:yyyy-MM-dd}, warned {warnedAt:yyyy-MM-dd})");
                if (!dryRun)
                {
                    user.DeletionRequestedAt = warnedAt;
                    user.DeletionReason = DeletionReason;
                    await AccountDeletionHelper.PermanentlyDeleteAsync(db, storage, logger, user);
                }
                deleted++;
                continue;
            }

            var deleteOn = (lastActive.AddMonths(months) > now + WarningNotice ? lastActive.AddMonths(months) : now + WarningNotice).Date;
            if (dryRun)
            {
                details.Add($"[dry run] warn {user.Id} (last active {lastActive:yyyy-MM-dd}, would be deleted from {deleteOn:yyyy-MM-dd})");
                warned++;
                continue;
            }

            if (await email.SendAsync(user.Email, "Your NOVIRA account will be deleted soon", BuildWarningHtml(deleteOn, months)))
            {
                user.InactivityWarnedAt = now;
                await db.SaveChangesAsync();
                details.Add($"warned {user.Id} (last active {lastActive:yyyy-MM-dd})");
                warned++;
            }
            else
            {
                details.Add($"warning email failed for {user.Id} — not marked, retried next run");
                warningFailed++;
            }
        }

        if (warned + deleted + warningFailed > 0 && !dryRun)
        {
            logger.LogInformation(
                "Inactive accounts: {Warned} warned, {Failed} warning email(s) failed, {Deleted} deleted",
                warned, warningFailed, deleted);
        }
        return new(warned, warningFailed, deleted, skippedPaid, dryRun, details);
    }

    private string BuildWarningHtml(DateTime deleteOn, int months)
    {
        var frontendBaseUrl = configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
        var signInUrl = WebUtility.HtmlEncode($"{frontendBaseUrl}/signin");
        var period = months % 12 == 0 ? $"{months / 12} year{(months == 12 ? "" : "s")}" : $"{months} months";

        // Same table-based, inline-styled layout as the other NOVIRA emails
        // (Outlook ignores flexbox/classes).
        var sb = new StringBuilder();
        sb.Append("<div style=\"background:#f8fafc;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;\">");
        sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:480px;margin:0 auto;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #e2e8f0;\">");
        sb.Append("<tr><td style=\"background:#020617;padding:28px 32px;\">");
        sb.Append("<p style=\"margin:0;font-size:13px;font-weight:700;letter-spacing:4px;color:#34d399;\">NOVIRA</p>");
        sb.Append("</td></tr>");
        sb.Append("<tr><td style=\"padding:32px;text-align:center;\">");
        sb.Append("<h1 style=\"margin:0 0 12px;font-size:20px;color:#020617;\">Do you still want your NOVIRA account?</h1>");
        sb.Append($"<p style=\"margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;\">You haven&rsquo;t used NOVIRA for {period}. So we don&rsquo;t keep your data longer than needed, we&rsquo;ll delete your account and everything in it on or after <strong>{deleteOn:d MMMM yyyy}</strong>. To keep it, just sign in once before then.</p>");
        sb.Append("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 auto;\"><tr>");
        sb.Append($"<td style=\"border-radius:999px;background:#34d399;\"><a href=\"{signInUrl}\" style=\"display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#020617;text-decoration:none;border-radius:999px;\">Sign in to keep my account</a></td>");
        sb.Append("</tr></table>");
        sb.Append("<p style=\"margin:20px 0 0;font-size:12px;color:#94a3b8;\">If you don&rsquo;t need it anymore, you don&rsquo;t have to do anything.</p>");
        sb.Append("</td></tr>");
        sb.Append("</table></div>");
        return sb.ToString();
    }
}
