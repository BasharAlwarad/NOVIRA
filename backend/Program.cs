using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Endpoints;
using Novira.Backend.Hubs;
using Novira.Backend.Models;
using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;
using QuestPDF.Infrastructure;

// Community license — free at NOVIRA's current revenue scale (QuestPDF's
// license is gated on the using organization's annual gross revenue, not
// seats/usage). Worth revisiting only if that ever changes — see
// docs/engineering/architecture/README.md's "Tier 2 services" PDF-rendering section.
QuestPDF.Settings.License = LicenseType.Community;

var builder = WebApplication.CreateBuilder(args);

// Error monitoring — off unless Sentry:Dsn is set (docs/product/App-Review.md E3).
builder.AddNoviraSentry();

// §2.4 T3: outside Development the backend refuses to start without its
// production settings (CORS origin, a real admin key, the proxy secret)
// rather than run with dev values (Services/ProductionSettings.cs).
if (!builder.Environment.IsDevelopment())
{
    var problems = ProductionSettings.Problems(builder.Configuration);
    if (problems.Count > 0)
    {
        throw new InvalidOperationException(
            "Production settings missing, refusing to start:\n- " + string.Join("\n- ", problems));
    }
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
    {
        // Cors:AllowedOrigins; localhost:3000 in Development when unset.
        policy
            .WithOrigins(ProductionSettings.AllowedOrigins(builder.Configuration, builder.Environment.IsDevelopment()))
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// NOVIRA_TEST_DB=1 switches to the local test database and refuses any
// non-local host (Data/DatabaseConnection.cs).
var connectionString = DatabaseConnection.Resolve(builder.Configuration);
builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));

builder.Services.AddHttpClient();

builder.Services.AddHttpClient<BundesagenturJobsucheClient>(client =>
{
    client.BaseAddress = new Uri("https://rest.arbeitsagentur.de/");
    client.DefaultRequestHeaders.Add("X-API-Key", "jobboerse-jobsuche");
    client.Timeout = TimeSpan.FromSeconds(20);
});
builder.Services.AddScoped<UniversityResearchService>();
// Email, document storage, Stripe lookups and the AI calls: the real
// services, or stand-ins that make no network call (testing track stage 1,
// 2026-12-10). Stand-ins only in Development on the local test database —
// see TestingMode.
var useFakeExternalServices = TestingMode.UseFakes(builder.Configuration, builder.Environment);
builder.Services.AddExternalServices(useFakeExternalServices);
builder.Services.AddScoped<OpportunitySyncService>();
builder.Services.AddSingleton<ApprovedOpportunityCache>();

builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddScoped<AdminAuthFilter>();
builder.Services.AddScoped<SessionAuthFilter>();
builder.Services.AddScoped<PaymentRecorder>();

// Live push for the in-app Messages system (Tier2+ only — see Message.cs's
// comment). Singleton, not scoped: the ticket store's whole job is holding
// state across requests (a ticket minted by one HTTP request must be
// consumable by the later, separate request that opens the Hub
// connection), and SignalR's own connection/group tracking is inherently
// singleton-scoped regardless.
builder.Services.AddSignalR();
builder.Services.AddSingleton<LiveMessagingTicketStore>();
builder.Services.AddSingleton<DevMagicLinkStore>();
builder.Services.AddSingleton<DevDeletionLinkStore>();

// Time-based automated messages (expiry reminders, Gold overdue) — the
// app's first background job, see ReminderService.cs. Reminders:Enabled
// (default true) can switch the hourly job off, e.g. for a second local
// instance sharing the same database.
builder.Services.AddScoped<ReminderService>();

// G6 notification emails (Services/EmailNotifier.cs). The unsubscribe-link
// tokens are signed with ASP.NET Data Protection; a fixed application name
// keeps old links valid when the app moves folders (keys stay in the default
// per-machine store; on Azure App Service that's the persisted %HOME%).
builder.Services.AddDataProtection().SetApplicationName("Novira.Backend");
builder.Services.AddSingleton<EmailPreferenceTokens>();
builder.Services.AddScoped<EmailNotifier>();
// Match-history retention (MatchHistory:RetentionMonths, default 24) runs
// in the same hourly job — see MatchHistoryRetentionService.cs.
builder.Services.AddScoped<MatchHistoryRetentionService>();
// The inactive-account rule (InactiveAccounts:Months, default 24) — same
// hourly job, see InactiveAccountService.cs.
builder.Services.AddScoped<InactiveAccountService>();
builder.Services.AddHostedService<ReminderBackgroundService>();

// Coarse per-IP ceiling on /leads. Note this only ever sees the Next.js
// server's IP for browser traffic (the frontend proxies the request
// server-side, see frontend/src/app/api/leads/route.ts) — real per-visitor
// throttling happens there, where the actual client IP is still visible.
// This backend limiter exists as defense-in-depth against someone calling
// the API directly and bypassing the frontend entirely.
// Sign-in requests per minute per address (auth-request-link and
// auth-verify below). 20 unless RateLimits:AuthPerMinute says otherwise —
// only the browser tests and the seed command raise it, because all their
// traffic comes from one machine (frontend/playwright.config.ts,
// scripts/test-backend.sh).
var authPermitLimit = builder.Configuration.GetValue("RateLimits:AuthPerMinute", 20);

// §2.4 T2: which visitor a request is for (Services/ClientAddress.cs).
var proxySharedSecret = builder.Configuration["Proxy:SharedSecret"];
var proxyTrustedHops = builder.Configuration.GetValue("Proxy:TrustedHops", 0);
string RateLimitKey(HttpContext httpContext) => ClientAddress.For(httpContext, proxySharedSecret, proxyTrustedHops);

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("leads", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: RateLimitKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));

    // Same coarse defense-in-depth reasoning as "leads" above — this is a
    // public, no-admin-key endpoint (anyone who finished the assessment can
    // call it, not just the founder), so the real per-visitor throttling
    // needs to live in the frontend Route Handler where the actual client
    // IP is visible; this is the backend-side ceiling underneath that.
    options.AddPolicy("opportunity-counts", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: RateLimitKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));

    // Requesting a link sends a real email — same coarse per-IP ceiling
    // shape as "leads" (the frontend proxy's own tighter budget is the real
    // per-visitor throttle; this is defense-in-depth underneath it).
    options.AddPolicy("auth-request-link", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: RateLimitKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = authPermitLimit,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));

    // Token brute-forcing is already computationally infeasible (256 bits of
    // entropy, see TokenGenerator) — this is the OWASP-recommended rate
    // limit as a defense-in-depth backstop, not the primary defense.
    options.AddPolicy("auth-verify", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: RateLimitKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = authPermitLimit,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));

    // Uploads are limited per signed-in user by UploadRateLimitFilter, not
    // here — this middleware runs before sign-in is checked. The four
    // policies above are per visitor since 2026-12-21 (RateLimitKey).
});

var app = builder.Build();

// §2.4 T3: security headers on every response. The API only returns JSON
// and files, so its CSP allows nothing to load or frame it. HSTS outside
// Development: TLS ends at the host's front end, so it is sent as a plain
// header (UseHsts only sends it on requests it sees as https). Redirecting
// http to https is the host's "HTTPS only" setting (deploy checklist).
var sendHsts = !app.Environment.IsDevelopment();
app.Use((context, next) =>
{
    var headers = context.Response.Headers;
    headers["X-Content-Type-Options"] = "nosniff";
    headers["X-Frame-Options"] = "DENY";
    headers["Referrer-Policy"] = "no-referrer";
    headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
    if (sendHsts)
    {
        headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
    }
    return next(context);
});

app.UseCors("frontend");
app.UseRateLimiter();

// OpportunitySeeder retired 2026-08-12 — it was only ever meant to bootstrap
// the admin approve/deny flow before real data existed (see the seeder's own
// comment). Real data exists now (Bundesagentur sync); leaving this call in
// meant that any time the Opportunities table was ever emptied (e.g. cleared
// by hand in Neon), the next app startup would silently reinsert 10 fake
// rows with no way to distinguish "empty on purpose" from "fresh install" —
// which is exactly what happened here. Do not re-add without addressing that.

app.MapGet("/", () => Results.Ok(new
{
    message = "NOVIRA API is running"
}));

// §2.4 uptime: GET /health for the uptime monitor. 200 when the database
// answers within 5 seconds, 503 otherwise; no details either way (the
// endpoint is public). Not rate-limited: a monitor calls it every minute.
app.MapGet("/health", async (AppDbContext db, HttpContext context) =>
{
    context.Response.Headers.CacheControl = "no-store";
    using var timeout = CancellationTokenSource.CreateLinkedTokenSource(context.RequestAborted);
    timeout.CancelAfter(TimeSpan.FromSeconds(5));
    bool databaseUp;
    try
    {
        databaseUp = await db.Database.CanConnectAsync(timeout.Token);
    }
    catch (Exception)
    {
        databaseUp = false;
    }
    return databaseUp
        ? Results.Json(new { status = "ok" })
        : Results.Json(new { status = "unavailable" }, statusCode: StatusCodes.Status503ServiceUnavailable);
});

app.MapOpportunitiesAdminEndpoints();
app.MapMatchingEndpoints();
app.MapMatchActivityEndpoints();
app.MapMatchAnalyticsAdminEndpoints();
app.MapOpportunityCountsEndpoints();
app.MapFundingEndpoints();
app.MapFamilyShareEndpoints();
app.MapInterviewPracticeEndpoints();
app.MapAuthEndpoints();
app.MapDocumentsEndpoints();
app.MapDocumentsAdminEndpoints();
app.MapRevenueAdminEndpoints();
app.MapInboxAdminEndpoints();
app.MapAdminNavEndpoints();
app.MapAccountEndpoints();
app.MapEmailPreferencesEndpoints();
app.MapMessagesEndpoints();
app.MapPurchasesEndpoints();
app.MapStripeWebhookEndpoints();
app.MapIntakeEndpoints();
app.MapCvRequestsEndpoints();
app.MapCvRequestsAdminEndpoints();
app.MapCvReferenceSettingsAdminEndpoints();
app.MapTier3Endpoints();
app.MapTier3AdminEndpoints();
app.MapHub<MessagesHub>("/hubs/messages");

// Dev-only: browse recently-generated magic links instead of scrolling
// terminal output for them (see DevMagicLinkStore.cs's own comment for
// why this exists — Resend's sandbox tier can't deliver to any address but
// the real account owner's). Registered only in Development, not just
// admin-key-gated, so the route structurally doesn't exist outside local
// dev regardless of any config mistake — same discipline the console log
// line it mirrors already follows.
// Stand-in routes (fake Stripe sessions, fake file links, fake outbox):
// only when the stand-ins themselves are on — see TestingMode.
if (useFakeExternalServices)
{
    app.MapFakeServicesEndpoints();
}

if (app.Environment.IsDevelopment())
{
    app.MapGet("/admin/dev-magic-links", (DevMagicLinkStore store) => Results.Ok(store.GetRecent()))
        .AddEndpointFilter<AdminAuthFilter>();

    // Same discipline, same dev-only gate, for the account-deletion confirm
    // link (found live 2026-11-26, full-app QA pass — see
    // DevDeletionLinkStore.cs's own comment).
    app.MapGet("/admin/dev-deletion-links", (DevDeletionLinkStore store) => Results.Ok(store.GetRecent()))
        .AddEndpointFilter<AdminAuthFilter>();

    // B3 testing (2026-12-09): set a user's trial end, e.g. into the past
    // to see the after-trial state without waiting 14 days. Dev only, like
    // the two routes above; the end-to-end suite will use it too.
    app.MapPost("/admin/dev/users/{id:guid}/trial-ends-at", async (Guid id, DevTrialRequest request, AppDbContext db) =>
    {
        var user = await db.Users.FindAsync(id);
        if (user is null) return Results.NotFound(new { message = "User not found." });
        user.TrialEndsAt = request.TrialEndsAt;
        await db.SaveChangesAsync();
        return Results.Ok(new { user.Id, user.TrialEndsAt });
    })
    .AddEndpointFilter<AdminAuthFilter>();
}

// Manual trigger for the reminder job (admin-key protected). Always
// available as a dry run, or a real run against the real clock; `asOf`
// (simulate a different date) is honoured only in Development, and only
// together with a single userId or as a dry run, so a simulated run can't
// message — or record reminders against — anyone else.
app.MapPost("/admin/reminders/run", async (
    ReminderService reminders, IHostEnvironment environment,
    Guid? userId, DateTime? asOf, bool? dryRun) =>
{
    if (asOf is not null && (!environment.IsDevelopment() || (userId is null && dryRun != true)))
    {
        return Results.BadRequest(new { message = "asOf is development-only and needs a userId or dryRun=true." });
    }
    var now = asOf?.ToUniversalTime() ?? DateTime.UtcNow;
    return Results.Ok(await reminders.RunAsync(now, userId, dryRun ?? false));
}).AddEndpointFilter<AdminAuthFilter>();

// Runs the match-history retention now. No simulated date on purpose: it
// works across every account, so a future asOf would really minimise real
// data. dryRun=true reports how many events are due without changing them.
app.MapPost("/admin/match-history/retention/run", async (MatchHistoryRetentionService retention, bool? dryRun) =>
    Results.Ok(await retention.RunAsync(DateTime.UtcNow, dryRun ?? false)))
    .AddEndpointFilter<AdminAuthFilter>();

// Runs the inactive-account rule now. A simulated date (asOf) is
// development-only and only with dryRun=true: a real run deletes accounts,
// so it only ever uses the real clock.
app.MapPost("/admin/inactive-accounts/run", async (
    InactiveAccountService inactive, IHostEnvironment environment, DateTime? asOf, bool? dryRun) =>
{
    if (asOf is not null && (!environment.IsDevelopment() || dryRun != true))
    {
        return Results.BadRequest(new { message = "asOf is development-only and needs dryRun=true." });
    }
    return Results.Ok(await inactive.RunAsync(asOf?.ToUniversalTime() ?? DateTime.UtcNow, dryRun ?? false));
}).AddEndpointFilter<AdminAuthFilter>();

// Purges archived billing records past their retention period (the hourly
// job does this too). Real clock only; only expired records are touched.
app.MapPost("/admin/billing-archive/purge", async (AppDbContext db) =>
    Results.Ok(new { purged = await BillingArchiveService.PurgeExpiredAsync(db, DateTime.UtcNow) }))
    .AddEndpointFilter<AdminAuthFilter>();

app.MapPost("/leads", async (
    SaveResultRequest request,
    AppDbContext db,
    IEmailSender emailSender,
    IConfiguration configuration,
    ILoggerFactory loggerFactory) =>
{
    if (!MailAddress.TryCreate(request.Email, out var parsedEmail))
    {
        return Results.BadRequest(new { message = "Invalid email address." });
    }

    if (!IsWithinSizeLimits(request, out var sizeError))
    {
        return Results.BadRequest(new { message = sizeError });
    }

    // Normalize so "Foo@x.com" and "foo@x.com" hit the same row — the DB
    // unique index is case-sensitive and won't catch this on its own.
    var normalizedEmail = parsedEmail.Address.Trim().ToLowerInvariant();

    var logger = loggerFactory.CreateLogger("Leads");

    try
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);
        if (user is null)
        {
            user = new User { Email = normalizedEmail };
            db.Users.Add(user);
        }

        // Tier 1 profile snapshot — self-reported, no verification of any
        // kind (see the comment on User.cs). Overwritten on every capture,
        // not merged, so the row always reflects the most recent assessment.
        if (request.Profile is { } profile)
        {
            profile.ApplyTo(user);
        }

        // The DB write is the real conversion event and must succeed
        // regardless of whether the email provider is reachable.
        await db.SaveChangesAsync();

        var emailSent = await emailSender.SendAsync(
            normalizedEmail,
            "Your NOVIRA result",
            BuildResultEmailHtml(request with { Email = normalizedEmail }, configuration));

        return Results.Ok(new SaveResultResponse(Saved: true, EmailSent: emailSent));
    }
    catch (Exception ex)
    {
        // Never leak exception details (query text, stack traces, connection
        // info) to the caller — log server-side, return a generic message.
        logger.LogError(ex, "Failed to save lead or send result email.");
        return Results.Problem("Something went wrong. Please try again.", statusCode: 500);
    }
})
.RequireRateLimiting("leads");

app.Run();

// The result email goes through IEmailSender (Resend, or the test stand-in);
// it returns false instead of throwing, so the saved lead never depends on it.

const int MaxShortFieldLength = 300;
const int MaxLongFieldLength = 2000;
const int MaxListItems = 10;

static bool IsWithinSizeLimits(SaveResultRequest request, out string? error)
{
    // Every length check below uses `?.Length ?? 0` even on fields typed as
    // non-nullable `string` in C# — JSON body binding doesn't enforce that
    // annotation at runtime (RespectNullableAnnotations isn't enabled), so a
    // caller that omits a "required" property (or bypasses the frontend
    // entirely) can still produce an actual null here. This function runs
    // before the endpoint's try/catch, so a raw `.Length` on a null would
    // throw an unhandled NullReferenceException instead of the clean 400
    // this function exists to return.
    if ((request.VerdictHeading?.Length ?? 0) > MaxShortFieldLength
        || (request.VerdictBody?.Length ?? 0) > MaxLongFieldLength
        || (request.AdviceFactorLabel?.Length ?? 0) > MaxShortFieldLength
        || (request.AdviceText?.Length ?? 0) > MaxLongFieldLength
        || (request.Profile?.Country?.Length ?? 0) > MaxShortFieldLength
        || (request.Profile?.Age?.Length ?? 0) > MaxShortFieldLength
        || (request.Profile?.OccupationField?.Length ?? 0) > MaxShortFieldLength)
    {
        error = "One or more fields is too long.";
        return false;
    }

    var pathFit = request.PathFit ?? [];
    var documentChecklist = request.DocumentChecklist ?? [];
    var germanyConnection = request.Profile?.GermanyConnection ?? [];
    var targetFields = request.Profile?.TargetOccupationFields ?? [];
    var eligibilityChecks = request.EligibilityChecks ?? [];

    if (pathFit.Count > MaxListItems || documentChecklist.Count > MaxListItems
        || germanyConnection.Count > MaxListItems || eligibilityChecks.Count > MaxListItems
        || targetFields.Count > MaxListItems)
    {
        error = "Too many items in the request.";
        return false;
    }

    if (pathFit.Any(f => (f.PathLabel?.Length ?? 0) > MaxShortFieldLength || (f.FitLabel?.Length ?? 0) > MaxShortFieldLength)
        || documentChecklist.Any(item => (item?.Length ?? 0) > MaxLongFieldLength)
        || eligibilityChecks.Any(c => (c.Label?.Length ?? 0) > MaxShortFieldLength || (c.Explanation?.Length ?? 0) > MaxLongFieldLength))
    {
        error = "One or more fields is too long.";
        return false;
    }

    error = null;
    return true;
}

static string Encode(string value) => WebUtility.HtmlEncode(value);

// Only ever link the branded button to our own frontend — otherwise a
// caller could set ContinueUrl to any external site and get a "View my full
// result on NOVIRA" button pointing at a phishing page.
static bool IsAllowedContinueUrl(string? url, IConfiguration configuration)
{
    var allowedBaseUrl = configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";

    if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)
        || !Uri.TryCreate(allowedBaseUrl, UriKind.Absolute, out var allowedUri))
    {
        return false;
    }

    return (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
        && Uri.Compare(uri, allowedUri, UriComponents.SchemeAndServer, UriFormat.SafeUnescaped, StringComparison.OrdinalIgnoreCase) == 0;
}

// Table-based layout with inline styles throughout: desktop Outlook renders
// with Word's engine and ignores flexbox/grid/CSS classes, so every visual
// element here has to survive being reduced to <table>/<td> + inline style.
static string BuildResultEmailHtml(SaveResultRequest request, IConfiguration configuration)
{
    var pathFit = request.PathFit ?? [];
    var documentChecklist = request.DocumentChecklist ?? [];
    var sb = new StringBuilder();

    sb.Append("<div style=\"background:#f8fafc;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;\">");
    sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:560px;margin:0 auto;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #e2e8f0;\">");

    // Header
    sb.Append("<tr><td style=\"background:#020617;padding:28px 32px;\">");
    sb.Append("<p style=\"margin:0;font-size:13px;font-weight:700;letter-spacing:4px;color:#6ee7b7;\">NOVIRA</p>");
    sb.Append("<p style=\"margin:4px 0 0;font-size:13px;color:#94a3b8;\">Study and work guidance in Germany</p>");
    sb.Append("</td></tr>");

    // Verdict
    sb.Append("<tr><td style=\"padding:32px;\">");
    sb.Append("<p style=\"margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:2px;color:#059669;text-transform:uppercase;\">Your result</p>");
    sb.Append($"<h1 style=\"margin:0 0 12px;font-size:22px;line-height:1.3;color:#020617;\">{Encode(request.VerdictHeading)}</h1>");
    sb.Append($"<p style=\"margin:0;font-size:15px;line-height:1.6;color:#475569;\">{Encode(request.VerdictBody)}</p>");
    sb.Append("</td></tr>");

    // Path fit bars
    if (pathFit.Count > 0)
    {
        sb.Append("<tr><td style=\"padding:0 32px 24px;border-top:1px solid #f1f5f9;padding-top:24px;\">");
        sb.Append("<p style=\"margin:0 0 16px;font-size:14px;font-weight:700;color:#0f172a;\">How you compare across paths</p>");

        foreach (var fit in pathFit)
        {
            var barColor = fit.Highlighted ? "#10b981" : "#cbd5e1";
            var labelColor = fit.Highlighted ? "#047857" : "#64748b";
            var barPercent = Math.Clamp(fit.BarPercent, 0, 100);

            sb.Append("<div style=\"margin-bottom:14px;\">");
            sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\"><tr>");
            sb.Append($"<td style=\"font-size:13px;font-weight:600;color:#0f172a;\">{Encode(fit.PathLabel)}</td>");
            sb.Append($"<td align=\"right\" style=\"font-size:12px;font-weight:600;color:{labelColor};\">{Encode(fit.FitLabel)}</td>");
            sb.Append("</tr></table>");
            sb.Append("<div style=\"margin-top:6px;height:10px;width:100%;background:#f1f5f9;border-radius:999px;overflow:hidden;\">");
            sb.Append($"<div style=\"height:10px;width:{barPercent}%;background:{barColor};border-radius:999px;\"></div>");
            sb.Append("</div></div>");
        }

        sb.Append("</td></tr>");
    }

    // Requirements-based eligibility check — see docs/engineering/studies/Matching-Algorithm-Study.md §7
    var eligibilityChecks = request.EligibilityChecks ?? [];
    if (eligibilityChecks.Count > 0)
    {
        sb.Append("<tr><td style=\"padding:0 32px 24px;border-top:1px solid #f1f5f9;padding-top:24px;\">");
        sb.Append("<p style=\"margin:0 0 4px;font-size:14px;font-weight:700;color:#0f172a;\">How you compare against the real requirements</p>");
        sb.Append("<p style=\"margin:0 0 14px;font-size:11px;color:#94a3b8;\">Based on Germany&rsquo;s own official admission/visa requirements for this path.</p>");

        foreach (var check in eligibilityChecks)
        {
            var (badgeBg, badgeColor, badgeLabel) = check.Status switch
            {
                EligibilityCheckStatus.Met => ("#ecfdf5", "#047857", "Met"),
                EligibilityCheckStatus.Fixed => ("#eff6ff", "#1d4ed8", "Extra step needed"),
                _ => ("#fffbeb", "#b45309", "You&rsquo;ll need this"),
            };

            sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin-bottom:10px;border:1px solid #e2e8f0;border-radius:16px;\"><tr><td style=\"padding:12px 16px;\">");
            sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\"><tr>");
            sb.Append($"<td style=\"font-size:13px;font-weight:600;color:#0f172a;\">{Encode(check.Label)}</td>");
            sb.Append($"<td align=\"right\"><span style=\"display:inline-block;padding:3px 10px;border-radius:999px;background:{badgeBg};color:{badgeColor};font-size:11px;font-weight:700;\">{badgeLabel}</span></td>");
            sb.Append("</tr></table>");
            sb.Append($"<p style=\"margin:6px 0 0;font-size:12px;line-height:1.6;color:#475569;\">{Encode(check.Explanation)}</p>");
            sb.Append("</td></tr></table>");
        }

        sb.Append("</td></tr>");
    }

    // Improvement advice
    if (!string.IsNullOrWhiteSpace(request.AdviceText))
    {
        sb.Append("<tr><td style=\"padding:0 32px 24px;border-top:1px solid #f1f5f9;padding-top:24px;\">");
        sb.Append("<p style=\"margin:0 0 12px;font-size:14px;font-weight:700;color:#0f172a;\">How to strengthen your profile</p>");
        sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#ecfdf5;border-radius:16px;\"><tr><td style=\"padding:16px;\">");

        if (!string.IsNullOrWhiteSpace(request.AdviceFactorLabel))
        {
            sb.Append($"<p style=\"margin:0 0 4px;font-size:13px;font-weight:700;color:#065f46;\">{Encode(request.AdviceFactorLabel)}</p>");
        }

        sb.Append($"<p style=\"margin:0;font-size:13px;line-height:1.6;color:#047857;\">{Encode(request.AdviceText)}</p>");
        sb.Append("</td></tr></table></td></tr>");
    }

    // Document checklist
    if (documentChecklist.Count > 0)
    {
        sb.Append("<tr><td style=\"padding:0 32px 32px;border-top:1px solid #f1f5f9;padding-top:24px;\">");
        sb.Append("<p style=\"margin:0 0 12px;font-size:14px;font-weight:700;color:#0f172a;\">Documents you&rsquo;ll likely need</p>");

        foreach (var item in documentChecklist)
        {
            sb.Append("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin-bottom:8px;\"><tr>");
            sb.Append("<td valign=\"top\" style=\"padding-right:10px;padding-top:6px;\"><div style=\"width:6px;height:6px;border-radius:999px;background:#cbd5e1;\"></div></td>");
            sb.Append($"<td style=\"font-size:13px;line-height:1.6;color:#475569;\">{Encode(item)}</td>");
            sb.Append("</tr></table>");
        }

        sb.Append("<p style=\"margin:12px 0 0;font-size:11px;line-height:1.5;color:#94a3b8;\">General information based on typical requirements, not personalized legal or immigration advice. A licensed advisor can confirm exactly what applies to your situation.</p>");
        sb.Append("</td></tr>");
    }

    // CTA — a "bulletproof" table+anchor button (not an image) so it renders
    // and stays clickable even with images blocked, and survives Outlook's
    // Word rendering engine, which ignores CSS on plain <a> tags.
    if (IsAllowedContinueUrl(request.ContinueUrl, configuration))
    {
        sb.Append("<tr><td style=\"padding:0 32px 32px;border-top:1px solid #f1f5f9;padding-top:24px;text-align:center;\">");
        sb.Append("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 auto;\"><tr>");
        sb.Append($"<td style=\"border-radius:999px;background:#34d399;\"><a href=\"{Encode(request.ContinueUrl!)}\" style=\"display:inline-block;padding:14px 32px;font-size:14px;font-weight:700;color:#020617;text-decoration:none;border-radius:999px;\">View my full result on NOVIRA</a></td>");
        sb.Append("</tr></table>");
        sb.Append("</td></tr>");
    }

    sb.Append("</table>");

    // Footer
    sb.Append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:560px;margin:16px auto 0;\"><tr><td style=\"padding:0 32px;text-align:center;\">");
    sb.Append("<p style=\"margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:2px;color:#059669;\">NOVIRA</p>");
    sb.Append("<p style=\"margin:0;font-size:11px;line-height:1.6;color:#94a3b8;\">NOVIRA helps people in Germany find study and work opportunities with the support of specialists, experts, and AI-assisted guidance.</p>");
    sb.Append("<p style=\"margin:8px 0 0;font-size:11px;color:#cbd5e1;\">You&rsquo;re receiving this because you requested your NOVIRA assessment result.</p>");
    sb.Append("</td></tr></table>");

    sb.Append("</div>");
    return sb.ToString();
}

record PathFitEntry(string PathLabel, string FitLabel, int BarPercent, bool Highlighted);

enum EligibilityCheckStatus
{
    Met,
    Addressable,
    Fixed,
}

record EligibilityCheckEntry(string Label, EligibilityCheckStatus Status, string Explanation);

// Tier 1 profile snapshot, sent alongside the display data on email capture.
// All nullable — the profile may be partial, and this is self-reported data
// with no verification (see the comment on Models/User.cs for the planned
// verification levels this deliberately does not attempt yet).
// Public (not the file's default internal) — AuthEndpoints.cs's
// RequestLinkRequest is a public record with a ProfileSnapshot? field, and a
// public record can't expose a less-accessible type in its members (CS0051).
public record ProfileSnapshot(
    string? Country,
    string? Age,
    EducationLevel? HighestEducation,
    string? OccupationField,
    WorkExperience? WorkExperience,
    DesiredPath? DesiredPath,
    LanguageLevel? GermanLevel,
    LanguageLevel? EnglishLevel,
    LanguageCertificateStatus? LanguageCertificate,
    PassportStatus? PassportStatus,
    List<GermanyConnection>? GermanyConnection,
    FinancialSituation? FinancialSituation,
    StartTimeline? StartTimeline,
    RegionFlexibility? RegionFlexibility,
    // Optional, up to 3 (docs/engineering/studies/Matching-Algorithm-Study.md §10). Last and
    // defaulted so callers that don't send it still bind.
    List<string>? TargetOccupationFields = null);

// Same overwrite-on-every-capture semantics used everywhere a profile
// snapshot gets written onto a User — /leads (below), /auth/verify (after
// the pending-profile deferred-write security fix, 2026-08-28), and
// /account/profile (added 2026-08-30). A single shared implementation so
// the 14-field assignment list can't drift between what used to be three
// separate copies — found worth doing while adding the third copy for the
// "already signed in, completed the assessment after" gap (see
// AccountEndpoints.cs's MapPost("/profile") for the bug this closes).
public static class ProfileSnapshotExtensions
{
    public static void ApplyTo(this ProfileSnapshot profile, User user)
    {
        user.Country = profile.Country;
        user.Age = profile.Age;
        user.HighestEducation = profile.HighestEducation;
        user.OccupationField = profile.OccupationField;
        user.WorkExperience = profile.WorkExperience;
        user.DesiredPath = profile.DesiredPath;
        user.GermanLevel = profile.GermanLevel;
        user.EnglishLevel = profile.EnglishLevel;
        user.LanguageCertificate = profile.LanguageCertificate;
        user.PassportStatus = profile.PassportStatus;
        user.GermanyConnection = profile.GermanyConnection;
        user.FinancialSituation = profile.FinancialSituation;
        user.StartTimeline = profile.StartTimeline;
        user.RegionFlexibility = profile.RegionFlexibility;
        user.TargetOccupationFields = CleanTargetFields(profile.TargetOccupationFields, profile.OccupationField);
        user.ProfileUpdatedAt = DateTime.UtcNow;
    }

    // Only real taxonomy keys, no duplicates, not the background field
    // itself, at most 3 — anything else is dropped rather than rejected,
    // same as every other self-reported field here.
    public const int MaxTargetFields = 3;

    public static List<string> CleanTargetFields(List<string>? fields, string? background) =>
        (fields ?? [])
            .Where(f => f is not null && f != "other" && OccupationFields.All.Contains(f))
            .Where(f => !string.Equals(f, background, StringComparison.OrdinalIgnoreCase))
            .Distinct()
            .Take(MaxTargetFields)
            .ToList();
}

record SaveResultRequest(
    string Email,
    string VerdictHeading,
    string VerdictBody,
    string? AdviceFactorLabel,
    string? AdviceText,
    List<PathFitEntry> PathFit,
    List<string> DocumentChecklist,
    string? ContinueUrl,
    ProfileSnapshot? Profile,
    List<EligibilityCheckEntry>? EligibilityChecks);

record SaveResultResponse(bool Saved, bool EmailSent);

// Dev-only B3 test helper (POST /admin/dev/users/{id}/trial-ends-at).
record DevTrialRequest(DateTime? TrialEndsAt);

// Lets the API tests start the app with WebApplicationFactory<Program>
// (testing track stage 2).
public partial class Program;
