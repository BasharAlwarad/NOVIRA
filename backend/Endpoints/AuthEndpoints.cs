using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Hubs;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

// Profile is optional — verifying an email doesn't require a completed
// assessment — but when it's present (the normal case: requesting a link
// straight off the result page, same as /leads), it eventually gets
// captured onto the Users row the same way /leads does. Without this, a
// user who signs up via SignupPrompt without ever using SaveResultPrompt
// first would land on a Users row with an empty profile, which then makes
// /matches' MatchingService hard filters correctly find nothing — a real
// bug fixed 2026-08-16: /opportunity-counts recomputes counts fresh from
// the in-browser answers every time, so it looked fine even though the
// persisted row backing /matches was empty.
//
// IMPORTANT (fixed 2026-08-28, found in code review): the profile is NOT
// applied to the User row here. It's held on the MagicLinkToken
// (PendingProfileJson) and only applied inside /auth/verify, after the
// token has actually been consumed — i.e. after whoever clicked the link
// has proven they own the inbox it was emailed to. The original version
// applied it immediately at request time, which meant anyone who merely
// knew a victim's email could silently overwrite their stored profile
// (feeding real /matches results) without ever proving ownership.
//
// KeepExistingProfile (added 2026-12-21, found live): the standalone
// /signin page sends whatever assessment this browser holds, which may be
// someone else's (a shared family computer, or the founder signing in as
// several test personas from one browser: six personas lost their own
// answers this way). With it set, /auth/verify uses the profile only for an
// account that has none yet. The assessment's own save box leaves it unset:
// there the person has just answered and chooses to save those answers.
public record RequestLinkRequest(string Email, ProfileSnapshot? Profile, bool KeepExistingProfile = false);
public record RequestLinkResponse(bool EmailSent);
// Either Token (the link) or Email + Code (the 6-digit code typed on the
// page where sign-in started — added 2026-12-06, docs/product/App-Review.md A4).
public record VerifyRequest(string? Token, string? Email = null, string? Code = null);
// HasProfile (added 2026-08-28, for the standalone /signin entry point) is
// `user.ProfileUpdatedAt is not null` — the same marker /leads and
// /auth/verify's profile-application both set exactly when a real Tier 1
// profile snapshot has ever been written. Lets the frontend land a
// profile-less fresh signup somewhere useful (/account) instead of /matches,
// which would otherwise just show an unexplained empty result.
// TrialStarted (added 2026-12-21, B3 analytics): this sign-in started the
// 14-day trial, so the frontend sends one "Trial started" event. No data
// beyond that true/false.
public record VerifyResponse(string SessionToken, string Email, bool HasProfile, bool TrialStarted = false);
// Id: the NOVIRA user id — /api/checkout (frontend) puts it on Stripe
// Payment Link URLs as client_reference_id, so the Stripe webhook knows
// whose payment it is (added 2026-12-05).
public record MeResponse(
    Guid Id,
    string Email, bool HasProfile, string EffectiveTier, DateTime? DeletionScheduledFor,
    DateTime? TrialEndsAt = null);

/// <summary>
/// The account-signup boundary from docs/product/Plan.md §4 — free, email-only,
/// magic-link auth. No password anywhere (avoids storing/hashing a whole
/// second class of secret) and no full ASP.NET Core Identity (would pull in
/// its own UserManager/SignInManager/migrations for a User model that
/// already has a real custom shape — see docs/engineering/studies/Matching-Algorithm-Study.md §8-
/// adjacent reasoning in CLAUDE.md's auth section). Two DB-backed token
/// kinds, both hashed at rest per OWASP's Forgot Password Cheat Sheet
/// (never store the raw bearer secret): MagicLinkToken (15 min, single-use,
/// proves email ownership) and Session (30 days, created only after a
/// successful verify, proves "logged in" — real DB rows so logout is a real
/// revocation, not just a client-side cookie clear).
///
/// The backend never sets a browser cookie directly — it returns the raw
/// session token in the JSON body, and only the Next.js Route Handler
/// (frontend/src/app/api/auth/verify/route.ts) turns that into the actual
/// HttpOnly/Secure/SameSite=Lax cookie, same "browser never talks to the
/// backend directly" rule the rest of the app already follows.
/// </summary>
public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/auth");

        group.MapPost("/request-link", async (
            RequestLinkRequest request,
            AppDbContext db,
            IEmailSender emailSender,
            IConfiguration configuration,
            ILoggerFactory loggerFactory,
            IHostEnvironment hostEnvironment,
            DevMagicLinkStore devMagicLinkStore) =>
        {
            var logger = loggerFactory.CreateLogger("Auth");

            if (!MailAddress.TryCreate(request.Email, out var parsedEmail))
            {
                return Results.BadRequest(new { message = "Invalid email address." });
            }

            // Same normalize-and-upsert behavior as /leads — requesting a
            // link doesn't require having gone through email capture first;
            // it just proves ownership of whatever email is given, landing
            // on the same Users row either way (one identity, not a
            // separate "auth users" table).
            var normalizedEmail = parsedEmail.Address.Trim().ToLowerInvariant();

            try
            {
                var user = await db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);
                if (user is null)
                {
                    user = new User { Email = normalizedEmail };
                    db.Users.Add(user);
                    await db.SaveChangesAsync();
                }

                // Only the most recently requested link should ever work —
                // invalidate anything still outstanding for this user.
                var priorTokens = await db.MagicLinkTokens
                    .Where(t => t.UserId == user.Id && t.UsedAt == null)
                    .ToListAsync();
                db.MagicLinkTokens.RemoveRange(priorTokens);

                // The profile is deliberately NOT written to `user` here —
                // see the doc comment on RequestLinkRequest above. It rides
                // along on the token and is only applied once the token is
                // actually consumed at /auth/verify, after ownership of this
                // inbox is proven.
                var rawToken = TokenGenerator.GenerateRawToken();
                var code = SignInCode.Generate();
                var tokenId = Guid.NewGuid();
                db.MagicLinkTokens.Add(new MagicLinkToken
                {
                    Id = tokenId,
                    UserId = user.Id,
                    TokenHash = TokenGenerator.Hash(rawToken),
                    CodeHash = SignInCode.Hash(tokenId, code),
                    ExpiresAt = DateTime.UtcNow.AddMinutes(15),
                    PendingProfileJson = request.Profile is { } profile ? JsonSerializer.Serialize(profile) : null,
                    PendingProfileOnlyIfMissing = request.KeepExistingProfile,
                });
                await db.SaveChangesAsync();

                // Dev-only convenience so the flow is testable without a
                // working Resend account in every local session — never
                // fires outside Development, and never touches the actual
                // response body (which is identical in every environment).
                if (hostEnvironment.IsDevelopment())
                {
                    var devVerifyUrl = $"{configuration["Frontend:BaseUrl"] ?? "http://localhost:3000"}/auth/verify?token={rawToken}";
                    logger.LogInformation("[DEV ONLY] Magic link for {Email}: {Url}", normalizedEmail, devVerifyUrl);
                    devMagicLinkStore.Record(normalizedEmail, devVerifyUrl, code);
                }

                var emailSent = await SendMagicLinkEmailAsync(
                    normalizedEmail, rawToken, code, emailSender, configuration, logger);

                // Reporting true delivery status here does NOT leak whether
                // the email already had an account (the account is upserted
                // regardless, and Resend succeeding/failing is independent
                // of that) — it only reports on this app's own email
                // infrastructure, same non-enumeration-risk reasoning /leads
                // already relies on for its own emailSent field. A
                // misconfigured/down Resend must be visible here, not
                // silently swallowed — that's the whole delivery mechanism
                // for this token, unlike /leads where the DB save succeeds
                // independent of email.
                return Results.Ok(new RequestLinkResponse(EmailSent: emailSent));
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Failed to process magic link request.");
                return Results.Problem("Something went wrong. Please try again.", statusCode: 500);
            }
        })
        .RequireRateLimiting("auth-request-link");

        group.MapPost("/verify", async (
            VerifyRequest request, AppDbContext db, IDocumentStorage storage, ILoggerFactory loggerFactory,
            IHubContext<MessagesHub> hub) =>
        {
            MagicLinkToken? magicLinkToken;
            if (!string.IsNullOrWhiteSpace(request.Code) || !string.IsNullOrWhiteSpace(request.Email))
            {
                magicLinkToken = await ClaimByCodeAsync(db, request.Email, request.Code);
                if (magicLinkToken is null)
                {
                    return Results.BadRequest(new { message = WrongCodeMessage });
                }
            }
            else
            {
                magicLinkToken = await ClaimByLinkAsync(db, request.Token);
                if (magicLinkToken is null)
                {
                    return Results.BadRequest(new { message = "This link is invalid or has expired." });
                }
            }

            var user = await db.Users.FindAsync(magicLinkToken.UserId);
            if (user is null)
            {
                return Results.BadRequest(new { message = "This link is invalid or has expired." });
            }

            // The lazy sweep for the account-deletion cooling-off flow
            // (AccountEndpoints.cs) — this app has no scheduler
            // infrastructure, so the real, permanent deletion happens the
            // next time anyone actually touches the account, and signing
            // back in during/after the window is exactly that. If the 7
            // days have passed, finish the deletion now instead of ever
            // creating a new session for a row that's about to not exist.
            if (user.DeletionScheduledFor is { } scheduledFor && scheduledFor <= DateTime.UtcNow)
            {
                await AccountDeletionHelper.PermanentlyDeleteAsync(db, storage, loggerFactory.CreateLogger("Auth"), user);
                return Results.BadRequest(new { message = "This account was permanently deleted." });
            }

            // The trust boundary this token exists for: ownership of the
            // inbox is now proven (the atomic claim above succeeded), so the
            // profile snapshot that rode along with the request can now
            // safely be applied — same overwrite-on-every-capture semantics
            // as /leads, just deferred to this point instead of request time
            // (see the doc comment on RequestLinkRequest for why).
            // A /signin request (PendingProfileOnlyIfMissing) never replaces
            // answers the account already has: see KeepExistingProfile on
            // RequestLinkRequest.
            if (!string.IsNullOrWhiteSpace(magicLinkToken.PendingProfileJson)
                && !(magicLinkToken.PendingProfileOnlyIfMissing && user.ProfileUpdatedAt is not null))
            {
                var profile = JsonSerializer.Deserialize<ProfileSnapshot>(magicLinkToken.PendingProfileJson);
                profile?.ApplyTo(user);
            }

            var rawSessionToken = TokenGenerator.GenerateRawToken();
            db.Sessions.Add(new Session
            {
                UserId = user.Id,
                TokenHash = TokenGenerator.Hash(rawSessionToken),
                ExpiresAt = DateTime.UtcNow.AddDays(30),
            });

            var isFirstSignIn = user.WelcomedAt is null;
            var trialStarted = false;
            if (isFirstSignIn)
            {
                user.WelcomedAt = DateTime.UtcNow;

                // B3: 14 days of Bronze from the first sign-in, only for
                // someone who has never paid (any purchase row, whatever its
                // status, means they already went through checkout).
                if (user.TrialEndsAt is null && !await db.Purchases.AnyAsync(p => p.UserId == user.Id))
                {
                    user.TrialEndsAt = DateTime.UtcNow.AddDays(EffectiveTierCalculator.TrialDays);
                    trialStarted = true;
                }
            }

            await db.SaveChangesAsync();

            // A one-time welcome (added 2026-12-03, founder's own ask) —
            // only after inbox ownership is proven above, and only once
            // (WelcomedAt). "Reply here" is only offered to Tier2+, the
            // only tiers that can actually send a message back
            // (MessagesEndpoints.cs's POST /).
            if (isFirstSignIn)
            {
                var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
                var canReply = EffectiveTierCalculator.Compute(purchases) is EffectiveTier.Tier2 or EffectiveTier.Tier3;
                await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.Welcome(canReply));
            }

            return Results.Ok(new VerifyResponse(rawSessionToken, user.Email, user.ProfileUpdatedAt is not null, trialStarted));
        })
        .RequireRateLimiting("auth-verify");

        var authenticated = app.MapGroup("/auth").AddEndpointFilter<SessionAuthFilter>();

        authenticated.MapGet("/me", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
            // Paid tier only: the frontend feeds it into upgrade options and
            // carry-up prices. The B3 trial travels separately as TrialEndsAt.
            var effectiveTier = EffectiveTierCalculator.Compute(purchases);

            return Results.Ok(new MeResponse(
                user.Id,
                user.Email, user.ProfileUpdatedAt is not null, effectiveTier.ToString(), user.DeletionScheduledFor,
                user.TrialEndsAt));
        });

        authenticated.MapPost("/logout", async (HttpContext httpContext, AppDbContext db) =>
        {
            // Real server-side revocation — deletes the Session row, not
            // just something the client is trusted to forget. A copy of the
            // raw token made before logout would stop working immediately.
            var rawToken = httpContext.Request.Headers["X-Session-Token"].ToString();
            var tokenHash = TokenGenerator.Hash(rawToken);
            var session = await db.Sessions.FirstOrDefaultAsync(s => s.TokenHash == tokenHash);

            if (session is not null)
            {
                db.Sessions.Remove(session);
                await db.SaveChangesAsync();
            }

            return Results.Ok(new { loggedOut = true });
        });
    }

    private const string WrongCodeMessage =
        "That code didn't work. Check you typed the code from the latest email, or ask for a new one.";

    // The link path. Atomic conditional UPDATE, not read-then-write — closes
    // a real race where two concurrent verify calls for the same token could
    // both read UsedAt==null before either write finishes. Known real
    // trigger: some corporate email gateways pre-fetch links to scan them,
    // which can race a single-use link ahead of the legitimate click. Only
    // the caller whose UPDATE actually matches a row may proceed. One
    // generic failure regardless of why (expired, used, never existed, lost
    // the race), so none of those states leak.
    private static async Task<MagicLinkToken?> ClaimByLinkAsync(AppDbContext db, string? rawToken)
    {
        if (string.IsNullOrWhiteSpace(rawToken))
        {
            return null;
        }

        var tokenHash = TokenGenerator.Hash(rawToken);
        var rowsAffected = await db.MagicLinkTokens
            .Where(t => t.TokenHash == tokenHash && t.UsedAt == null && t.ExpiresAt >= DateTime.UtcNow)
            .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.UsedAt, DateTime.UtcNow));

        return rowsAffected == 0
            ? null
            : await db.MagicLinkTokens.FirstAsync(t => t.TokenHash == tokenHash);
    }

    // The code path (added 2026-12-06). Only the newest outstanding token
    // can exist per user (request-link deletes older ones). An attempt is
    // counted atomically *before* comparing, so parallel guesses can't get
    // past MaxAttempts; the claim itself is the same atomic UPDATE as the
    // link path. Every failure gets the same answer.
    private static async Task<MagicLinkToken?> ClaimByCodeAsync(AppDbContext db, string? email, string? rawCode)
    {
        var code = SignInCode.Normalize(rawCode);
        if (code is null || !MailAddress.TryCreate(email, out var parsedEmail))
        {
            return null;
        }

        var normalizedEmail = parsedEmail.Address.Trim().ToLowerInvariant();
        var now = DateTime.UtcNow;
        var candidate = await db.MagicLinkTokens
            .AsNoTracking()
            .Where(t => t.UsedAt == null && t.ExpiresAt >= now && t.CodeHash != null
                && db.Users.Any(u => u.Id == t.UserId && u.Email == normalizedEmail))
            .OrderByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync();
        if (candidate is null)
        {
            return null;
        }

        var attemptCounted = await db.MagicLinkTokens
            .Where(t => t.Id == candidate.Id && t.CodeAttempts < SignInCode.MaxAttempts)
            .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.CodeAttempts, t => t.CodeAttempts + 1));
        if (attemptCounted == 0 || !SignInCode.Matches(candidate.Id, code, candidate.CodeHash!))
        {
            return null;
        }

        var claimed = await db.MagicLinkTokens
            .Where(t => t.Id == candidate.Id && t.UsedAt == null && t.ExpiresAt >= DateTime.UtcNow)
            .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.UsedAt, DateTime.UtcNow));
        return claimed == 0 ? null : candidate;
    }

    private static async Task<bool> SendMagicLinkEmailAsync(
        string email,
        string rawToken,
        string code,
        IEmailSender emailSender,
        IConfiguration configuration,
        ILogger logger)
    {
        // Built from configured Frontend:BaseUrl, never from the request's
        // Host header — the classic host-header-injection redirect vector
        // OWASP's cheat sheet calls out for password-reset-style links.
        var frontendBaseUrl = configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
        var verifyUrl = $"{frontendBaseUrl}/auth/verify?token={Uri.EscapeDataString(rawToken)}";

        // Sent through IEmailSender (Resend, or the test stand-in) — returns
        // false instead of throwing when the provider is unconfigured or down.
        // The code in the subject shows in the phone's notification, so it
        // can be typed without opening the email (same as Slack).
        var sent = await emailSender.SendAsync(
            email,
            $"Your NOVIRA sign-in code: {SignInCode.Display(code)}",
            BuildMagicLinkEmailHtml(verifyUrl, code));
        if (!sent)
        {
            logger.LogWarning("Magic link email not sent (email provider unconfigured or unavailable).");
        }
        return sent;
    }

    // Same table-based, inline-styled layout discipline as Program.cs's
    // BuildResultEmailHtml — desktop Outlook renders with Word's engine and
    // ignores flexbox/grid/CSS classes.
    public static string BuildMagicLinkEmailHtml(string verifyUrl, string code)
    {
        var encodedUrl = WebUtility.HtmlEncode(verifyUrl);
        var sb = new StringBuilder();

        sb.Append("<div style=\"background:#f8fafc;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;\">");
        sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:480px;margin:0 auto;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #e2e8f0;\">");

        sb.Append("<tr><td style=\"background:#020617;padding:28px 32px;\">");
        sb.Append("<p style=\"margin:0;font-size:13px;font-weight:700;letter-spacing:4px;color:#6ee7b7;\">NOVIRA</p>");
        sb.Append("</td></tr>");

        sb.Append("<tr><td style=\"padding:32px;text-align:center;\">");
        sb.Append("<h1 style=\"margin:0 0 12px;font-size:20px;color:#020617;\">Sign in to NOVIRA</h1>");
        sb.Append("<p style=\"margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;\">Click the button below to sign in and see your matching opportunities. The link and the code below expire in 15 minutes and work once.</p>");
        sb.Append("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 auto;\"><tr>");
        sb.Append($"<td style=\"border-radius:999px;background:#34d399;\"><a href=\"{encodedUrl}\" style=\"display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#020617;text-decoration:none;border-radius:999px;\">Sign in to NOVIRA</a></td>");
        sb.Append("</tr></table>");
        // The code (added 2026-12-06): for when the link opens in a
        // different browser than the one sign-in started in.
        sb.Append("<p style=\"margin:28px 0 8px;font-size:14px;line-height:1.6;color:#475569;\">Or type this code on the page where you asked to sign in:</p>");
        sb.Append($"<p style=\"margin:0;font-size:30px;font-weight:700;letter-spacing:6px;color:#020617;font-family:Menlo,Consolas,monospace;\">{WebUtility.HtmlEncode(SignInCode.Display(code))}</p>");
        sb.Append("<p style=\"margin:20px 0 0;font-size:12px;color:#94a3b8;\">If you didn&rsquo;t request this, you can safely ignore this email.</p>");
        sb.Append("</td></tr>");

        sb.Append("</table></div>");
        return sb.ToString();
    }
}
