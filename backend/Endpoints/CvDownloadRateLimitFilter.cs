using System.Threading.RateLimiting;
using Novira.Backend.Models;

namespace Novira.Backend.Endpoints;

// Per-user limit for the free basic CV download (D-A, GET /intake/cv-pdf).
// Rendering is cheap but not free (PDF layout + a photo fetch from blob
// storage), and the IP-based limiters are one shared bucket behind the
// Next.js proxy, so this keys on the signed-in user instead. Same shape as
// UploadRateLimitFilter; must run after SessionAuthFilter.
public class CvDownloadRateLimitFilter : IEndpointFilter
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
        if (context.HttpContext.Items["CurrentUser"] is not User user)
        {
            return Results.Unauthorized();
        }

        using var lease = Limiter.AttemptAcquire(user.Id);
        if (!lease.IsAcquired)
        {
            return Results.Json(
                new { message = "Too many CV downloads in a minute — please wait a moment and try again." },
                statusCode: StatusCodes.Status429TooManyRequests);
        }

        return await next(context);
    }
}
