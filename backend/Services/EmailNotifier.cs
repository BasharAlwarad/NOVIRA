using System.Net;
using Microsoft.AspNetCore.DataProtection;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

/// <summary>
/// G6 (2026-12-21, MVP plan §2.4, App-Review A3): a short email alongside an
/// important in-app message (access ending/ended, payment problem, CV
/// delivered, weekly digest), unless the user turned that type off.
/// Called after the message is saved; a failed or skipped email never undoes
/// it. Wording: MessageTemplates.Email*. Each email carries a signed
/// unsubscribe link and the List-Unsubscribe headers (RFC 8058), so mail apps
/// show their own unsubscribe button.
/// </summary>
public class EmailNotifier(
    AppDbContext db,
    IEmailSender email,
    EmailPreferenceTokens tokens,
    IConfiguration configuration,
    ILogger<EmailNotifier> logger)
{
    public async Task<bool> SendAsync(Guid userId, EmailCategory category, EmailText text)
    {
        var user = await db.Users.FindAsync(userId);
        if (user is null || user.DeletionScheduledFor is not null || user.EmailOptOut.HasFlag(category))
        {
            return false;
        }

        var frontend = (configuration["Frontend:BaseUrl"] ?? "http://localhost:3000").TrimEnd('/');
        var token = tokens.Create(user.Id);
        var preferencesUrl = $"{frontend}/email-preferences?token={Uri.EscapeDataString(token)}&type={category}";
        var oneClickUrl = $"{frontend}/api/email-preferences/one-click?token={Uri.EscapeDataString(token)}&type={category}";
        var headers = new Dictionary<string, string>
        {
            ["List-Unsubscribe"] = $"<{oneClickUrl}>",
            ["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click",
        };

        var sent = await email.SendAsync(user.Email, text.Subject, BuildHtml(text, frontend + text.Path, preferencesUrl), headers);
        if (!sent)
        {
            logger.LogWarning("Notification email {Category} to user {UserId} was not sent", category, userId);
        }
        return sent;
    }

    public static string BuildHtml(EmailText text, string buttonUrl, string preferencesUrl)
    {
        string E(string s) => WebUtility.HtmlEncode(s);
        return $"""
            <div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
              <p style="margin:0 0 16px;font-size:13px;font-weight:700;letter-spacing:3px;color:#047857;">NOVIRA</p>
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#0f172a;">{E(text.Line)}</p>
              <p style="margin:0 0 28px;"><a href="{E(buttonUrl)}" style="display:inline-block;background:#34d399;color:#020617;font-weight:600;font-size:14px;padding:10px 20px;border-radius:999px;text-decoration:none;">{E(text.ButtonLabel)}</a></p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">You get this email because you have a NOVIRA account. <a href="{E(preferencesUrl)}" style="color:#475569;">Unsubscribe from these emails or choose which ones you get</a>.</p>
            </div>
            """;
    }
}

/// <summary>
/// Signed, URL-safe tokens for the unsubscribe link: they name one user and
/// let the holder change only that user's email settings. ASP.NET Data
/// Protection signs and encrypts them, so there's no extra secret to manage.
/// </summary>
public class EmailPreferenceTokens(IDataProtectionProvider provider)
{
    private readonly IDataProtector protector = provider.CreateProtector("Novira.EmailPreferences.v1");

    public string Create(Guid userId) => protector.Protect(userId.ToString("N"));

    public Guid? Read(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;
        try
        {
            return Guid.TryParseExact(protector.Unprotect(token), "N", out var id) ? id : null;
        }
        catch (System.Security.Cryptography.CryptographicException)
        {
            return null;
        }
    }
}
