using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

// Token is the raw value, returned once when the link is created.
public record FamilyShareCreatedResponse(string Token, DateTime ExpiresAt);
public record FamilyShareStatusResponse(bool Active, DateTime? CreatedAt, DateTime? ExpiresAt);
public record FamilySharePublicResponse(FamilyShareSnapshot Snapshot, DateTime CreatedAt);

// G14 "Share with family" (docs/engineering/architecture/assessment-and-matching.md "G14").
public static class FamilyShareEndpoints
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static void MapFamilyShareEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/family-share").AddEndpointFilter<SessionAuthFilter>();

        group.MapGet("/", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var active = await ActiveFor(db, user.Id, DateTime.UtcNow);
            return Results.Ok(new FamilyShareStatusResponse(active is not null, active?.CreatedAt, active?.ExpiresAt));
        });

        // Creates a new link; any earlier link stops working.
        group.MapPost("/", async (FamilyShareSnapshot? snapshot, HttpContext httpContext, AppDbContext db) =>
        {
            if (FamilyShareValidator.Validate(snapshot) is { } error)
                return Results.Json(new { message = error }, statusCode: StatusCodes.Status400BadRequest);

            var user = (User)httpContext.Items["CurrentUser"]!;
            var now = DateTime.UtcNow;
            await RevokeAll(db, user.Id, now);

            var token = TokenGenerator.GenerateRawToken();
            var share = new FamilyShare
            {
                UserId = user.Id,
                TokenHash = TokenGenerator.Hash(token),
                Snapshot = JsonSerializer.Serialize(snapshot, Json),
                CreatedAt = now,
                ExpiresAt = now + FamilyShareValidator.LinkLifetime,
            };
            db.FamilyShares.Add(share);
            await db.SaveChangesAsync();
            return Results.Ok(new FamilyShareCreatedResponse(token, share.ExpiresAt));
        });

        group.MapDelete("/", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            await RevokeAll(db, user.Id, DateTime.UtcNow);
            return Results.NoContent();
        });

        // Public: whoever holds the link. Unknown, revoked and expired links
        // all look the same (404).
        app.MapGet("/family-share/view/{token}", async (string token, AppDbContext db) =>
        {
            if (token.Length is < 20 or > 100) return Results.NotFound();
            var hash = TokenGenerator.Hash(token);
            var now = DateTime.UtcNow;
            var share = await db.FamilyShares.AsNoTracking()
                .FirstOrDefaultAsync(s => s.TokenHash == hash && s.RevokedAt == null && s.ExpiresAt > now);
            if (share is null) return Results.NotFound();
            var snapshot = JsonSerializer.Deserialize<FamilyShareSnapshot>(share.Snapshot, Json)!;
            return Results.Ok(new FamilySharePublicResponse(snapshot, share.CreatedAt));
        }).RequireRateLimiting("opportunity-counts");
    }

    private static Task<FamilyShare?> ActiveFor(AppDbContext db, Guid userId, DateTime now) =>
        db.FamilyShares
            .Where(s => s.UserId == userId && s.RevokedAt == null && s.ExpiresAt > now)
            .OrderByDescending(s => s.CreatedAt)
            .FirstOrDefaultAsync();

    private static Task<int> RevokeAll(AppDbContext db, Guid userId, DateTime now) =>
        db.FamilyShares
            .Where(s => s.UserId == userId && s.RevokedAt == null)
            .ExecuteUpdateAsync(u => u.SetProperty(s => s.RevokedAt, now));
}
