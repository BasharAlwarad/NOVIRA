using System.Threading.RateLimiting;
using Novira.Backend.Models;

namespace Novira.Backend.Endpoints;

// Per-user upload limit (fixed 2026-12-05; found in the 2026-08-28 code
// review). Each document upload is a paid Claude vision call plus a blob
// write. The old ASP.NET rate-limit policy partitioned by client IP, but
// every browser request reaches the backend through the one Next.js proxy,
// so all users shared a single 10/min bucket — one user uploading a batch
// would 429 everyone else's uploads. The rate-limit middleware runs before
// sign-in is checked, so it can't key by user; this filter runs right
// after SessionAuthFilter instead and keys by the signed-in user's id.
//
// Shared by document uploads and the CV photo upload (one budget per user,
// as before). In-memory per backend instance, like the other limiters — a
// second instance would give each user a second budget.
public class UploadRateLimitFilter : IEndpointFilter
{
    public const int PermitsPerMinute = 10;

    private static readonly PartitionedRateLimiter<Guid> Limiter = PartitionedRateLimiter.Create<Guid, Guid>(
        userId => RateLimitPartition.GetFixedWindowLimiter(userId, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = PermitsPerMinute,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        }));

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        // Set by SessionAuthFilter, which runs first (group-level filter).
        if (context.HttpContext.Items["CurrentUser"] is not User user)
        {
            return Results.Unauthorized();
        }

        using var lease = Limiter.AttemptAcquire(user.Id);
        if (!lease.IsAcquired)
        {
            return Results.Json(
                new { message = "Too many uploads in a minute — please wait a moment and try again." },
                statusCode: StatusCodes.Status429TooManyRequests);
        }

        return await next(context);
    }
}
