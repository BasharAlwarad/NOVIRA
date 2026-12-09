using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record FundingOptionResponse(
    string Id,
    string Name,
    string Provider,
    FundingPath Path,
    IReadOnlyList<FundingLevel> Levels,
    string? Amount,
    string WhoApplies,
    FundingFromAbroad FromAbroad,
    string? German,
    int? MinWorkYears,
    string? Condition,
    DateOnly? NextDeadline,
    string? DeadlineNote,
    string Url,
    // Whether "Remind me" is offered: a deadline is known and the option
    // isn't one a stored reminder would reveal sensitive data about.
    bool Remindable);

public record FundingListResponse(string Checked, IReadOnlyList<FundingOptionResponse> Options);

public record FundingMatchResponse(IReadOnlyList<string> Ids);

// G16 funding finder (docs/research/Funding-Finder-Study.md). The list and the
// match are public: the match takes the same assessment profile as
// /opportunity-counts and stores nothing. Reminders need a session.
public static class FundingEndpoints
{
    public static FundingOptionResponse ToResponse(FundingOption o, DateOnly today) => new(
        o.Id, o.Name, o.Provider, o.Path, o.Levels, o.Amount, o.WhoApplies, o.FromAbroad,
        o.German, o.MinWorkYears, o.Condition, FundingCatalog.NextDeadline(o, today), o.DeadlineNote, o.Url,
        FundingCatalog.CanRemind(o, today));

    public static void MapFundingEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/funding", () =>
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            return Results.Ok(new FundingListResponse(
                FundingCatalog.Checked,
                FundingCatalog.All.Select(o => ToResponse(o, today)).ToList()));
        });

        app.MapPost("/funding/match", (ProfileSnapshot profile) =>
            Results.Ok(new FundingMatchResponse(
                FundingMatcher.Match(profile, FundingCatalog.All).Select(o => o.Id).ToList())))
            .RequireRateLimiting("opportunity-counts");

        var group = app.MapGroup("/funding").AddEndpointFilter<SessionAuthFilter>();

        group.MapGet("/reminders", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var ids = await db.FundingReminders.Where(r => r.UserId == user.Id).Select(r => r.FundingId).ToListAsync();
            return Results.Ok(new FundingMatchResponse(ids));
        });

        group.MapPut("/{id}/reminder", async (string id, HttpContext httpContext, AppDbContext db) =>
        {
            if (FundingCatalog.Find(id) is not { } option)
                return Results.Json(new { message = "Unknown funding option." }, statusCode: StatusCodes.Status404NotFound);
            if (!FundingCatalog.CanRemind(option, DateOnly.FromDateTime(DateTime.UtcNow)))
                return Results.Json(new { message = "There is no reminder for this option." }, statusCode: StatusCodes.Status400BadRequest);

            var user = (User)httpContext.Items["CurrentUser"]!;
            var exists = await db.FundingReminders.AnyAsync(r => r.UserId == user.Id && r.FundingId == id);
            if (!exists)
            {
                db.FundingReminders.Add(new FundingReminder { UserId = user.Id, FundingId = id });
                try
                {
                    await db.SaveChangesAsync();
                }
                catch (DbUpdateException)
                {
                    // A double click raced the unique index: the row exists, which is what was asked.
                }
            }
            return Results.NoContent();
        });

        group.MapDelete("/{id}/reminder", async (string id, HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            await db.FundingReminders.Where(r => r.UserId == user.Id && r.FundingId == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
