using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

// G6 (2026-12-21): which notification emails a user gets (EmailNotifier.cs).
// Two ways in, the same data:
// - signed in: GET/PUT /account/email-preferences (the /account page);
// - from an email, no sign-in: the signed token in the unsubscribe link
//   (GET/PUT /email-preferences, and POST /email-preferences/one-click for
//   the List-Unsubscribe-Post button mail apps show, RFC 8058).
// "off" lists the EmailCategory names that are turned off.
public record EmailPreferencesResponse(string Email, List<string> Off);
public record UpdateEmailPreferencesRequest(List<string>? Off);
public record UpdateEmailPreferencesByTokenRequest(string? Token, List<string>? Off);

public static class EmailPreferencesEndpoints
{
    public static readonly EmailCategory[] Categories =
        [EmailCategory.AccessExpiry, EmailCategory.PaymentProblem, EmailCategory.CvDelivered, EmailCategory.WeeklyDigest];

    private static List<string> OffNames(EmailCategory optOut) =>
        Categories.Where(c => optOut.HasFlag(c)).Select(c => c.ToString()).ToList();

    private static EmailCategory? Parse(List<string>? names)
    {
        var result = EmailCategory.None;
        foreach (var name in names ?? [])
        {
            if (!Enum.TryParse<EmailCategory>(name, out var c) || !Categories.Contains(c)) return null;
            result |= c;
        }
        return result;
    }

    // "beelwarad@example.com" -> "b•••@example.com": enough to recognise
    // the account on a page anyone holding the link can open.
    public static string Mask(string email)
    {
        var at = email.IndexOf('@');
        return at <= 0 ? "•••" : $"{email[0]}•••{email[at..]}";
    }

    private static IResult BadToken() =>
        Results.Json(new { message = "This link is not valid. Open the latest email from NOVIRA, or change your email settings on your account." }, statusCode: 400);

    private static IResult BadCategories() =>
        Results.Json(new { message = "Unknown email type." }, statusCode: 400);

    public static void MapEmailPreferencesEndpoints(this IEndpointRouteBuilder app)
    {
        var account = app.MapGroup("/account/email-preferences").AddEndpointFilter<SessionAuthFilter>();

        account.MapGet("/", (HttpContext httpContext) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            return Results.Ok(new EmailPreferencesResponse(user.Email, OffNames(user.EmailOptOut)));
        });

        account.MapPut("/", async (UpdateEmailPreferencesRequest request, HttpContext httpContext, AppDbContext db) =>
        {
            if (Parse(request.Off) is not { } optOut) return BadCategories();
            var current = (User)httpContext.Items["CurrentUser"]!;
            var user = await db.Users.FindAsync(current.Id);
            if (user is null) return Results.NotFound();
            user.EmailOptOut = optOut;
            await db.SaveChangesAsync();
            return Results.Ok(new EmailPreferencesResponse(user.Email, OffNames(user.EmailOptOut)));
        });

        app.MapGet("/email-preferences", async (string? token, EmailPreferenceTokens tokens, AppDbContext db) =>
        {
            if (tokens.Read(token) is not { } userId || await db.Users.FindAsync(userId) is not { } user) return BadToken();
            return Results.Ok(new EmailPreferencesResponse(Mask(user.Email), OffNames(user.EmailOptOut)));
        });

        app.MapPut("/email-preferences", async (UpdateEmailPreferencesByTokenRequest request, EmailPreferenceTokens tokens, AppDbContext db) =>
        {
            if (tokens.Read(request.Token) is not { } userId || await db.Users.FindAsync(userId) is not { } user) return BadToken();
            if (Parse(request.Off) is not { } optOut) return BadCategories();
            user.EmailOptOut = optOut;
            await db.SaveChangesAsync();
            return Results.Ok(new EmailPreferencesResponse(Mask(user.Email), OffNames(user.EmailOptOut)));
        });

        // RFC 8058: the mail app POSTs here when the user presses its own
        // unsubscribe button. Turns off the type of the email it came from.
        app.MapPost("/email-preferences/one-click", async (string? token, string? type, EmailPreferenceTokens tokens, AppDbContext db) =>
        {
            if (tokens.Read(token) is not { } userId || await db.Users.FindAsync(userId) is not { } user) return BadToken();
            if (Parse(type is null ? [] : [type]) is not { } category || category == EmailCategory.None) return BadCategories();
            user.EmailOptOut |= category;
            await db.SaveChangesAsync();
            return Results.Ok(new EmailPreferencesResponse(Mask(user.Email), OffNames(user.EmailOptOut)));
        });
    }
}
