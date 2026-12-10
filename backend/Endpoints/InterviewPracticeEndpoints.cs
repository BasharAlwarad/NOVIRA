using System.Threading.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record InterviewPracticeStatusResponse(bool Allowed, string? Reason, int UsedToday, int DailyLimit);
public record InterviewFeedbackRequest(string? QuestionId, string? Answer);
// camelCase for the page; InterviewFeedback's snake_case names are only for the model's JSON.
public record InterviewFeedbackView(bool OnTopic, List<string> Strengths, List<string> ToAdd, List<InterviewCorrection> Corrections, string ImprovedAnswer)
{
    public static InterviewFeedbackView From(InterviewFeedback f) => new(f.OnTopic, f.Strengths, f.ToAdd, f.Corrections, f.ImprovedAnswer);
}
public record InterviewFeedbackResponse(InterviewFeedbackView Feedback, int UsedToday, int DailyLimit);

// G15 AI interview practice (docs/engineering/architecture/cv-services.md "G15").
// Silver and Gold only, checked here (never trust the page). Answers and
// feedback are not stored; one usage row per successful call keeps the
// daily limit and the cost overview.
public static class InterviewPracticeEndpoints
{
    public const int DailyLimit = 10;

    // Stops parallel clicks from slipping past the daily count.
    private static readonly PartitionedRateLimiter<Guid> Burst = PartitionedRateLimiter.Create<Guid, Guid>(
        userId => RateLimitPartition.GetFixedWindowLimiter(userId, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 3,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        }));

    public static void MapInterviewPracticeEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/interview-practice").AddEndpointFilter<SessionAuthFilter>();

        group.MapGet("/status", async (HttpContext httpContext, AppDbContext db) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var now = DateTime.UtcNow;
            var (allowed, reason) = await TierGateAsync(db, user.Id);
            var used = await UsedSinceAsync(db, user.Id, now);
            return Results.Ok(new InterviewPracticeStatusResponse(allowed, reason, used, DailyLimit));
        });

        group.MapPost("/feedback", async (
            InterviewFeedbackRequest? request, HttpContext httpContext, AppDbContext db, IInterviewFeedbackGenerator generator) =>
        {
            var user = (User)httpContext.Items["CurrentUser"]!;
            var (allowed, reason) = await TierGateAsync(db, user.Id);
            if (!allowed) return Results.Json(new { message = reason }, statusCode: StatusCodes.Status403Forbidden);

            if (ValidateRequest(request) is { } error)
                return Results.Json(new { message = error }, statusCode: StatusCodes.Status400BadRequest);

            var now = DateTime.UtcNow;
            var used = await UsedSinceAsync(db, user.Id, now);
            if (used >= DailyLimit)
                return Results.Json(
                    new { message = $"You've used your {DailyLimit} practice answers for the last 24 hours. Please try again later." },
                    statusCode: StatusCodes.Status429TooManyRequests);

            using var lease = Burst.AttemptAcquire(user.Id);
            if (!lease.IsAcquired)
                return Results.Json(new { message = "Please wait a moment before sending the next answer." }, statusCode: StatusCodes.Status429TooManyRequests);

            var question = InterviewQuestions.Find(request!.QuestionId)!;
            var prompt = InterviewPromptBuilder.Build(question, request.Answer!.Trim(), user.OccupationField, user.GermanLevel?.ToString());
            var outcome = await generator.GenerateAsync(prompt, httpContext.RequestAborted);
            if (outcome.Feedback is null)
                return Results.Json(new { message = outcome.Error ?? "The feedback couldn't be created. Please try again." }, statusCode: StatusCodes.Status502BadGateway);

            db.InterviewPracticeUsages.Add(new InterviewPracticeUsage
            {
                UserId = user.Id,
                QuestionId = question.Id,
                CreatedAt = now,
                InputTokens = outcome.InputTokens,
                OutputTokens = outcome.OutputTokens,
                EstimatedCostUsd = outcome.EstimatedCostUsd,
            });
            await db.SaveChangesAsync();
            return Results.Ok(new InterviewFeedbackResponse(InterviewFeedbackView.From(outcome.Feedback), used + 1, DailyLimit));
        });
    }

    // Null when valid; otherwise a message for the user.
    public static string? ValidateRequest(InterviewFeedbackRequest? request)
    {
        if (request is null || InterviewQuestions.Find(request.QuestionId) is null) return "Please pick one of the questions.";
        var answer = request.Answer?.Trim() ?? "";
        if (answer.Length < 10) return "Please write a little more: a few sentences in German.";
        if (answer.Length > InterviewPromptBuilder.MaxAnswerLength)
            return $"Please keep your answer under {InterviewPromptBuilder.MaxAnswerLength} characters.";
        return null;
    }

    private static async Task<(bool Allowed, string? Reason)> TierGateAsync(AppDbContext db, Guid userId)
    {
        var purchases = await db.Purchases.Where(p => p.UserId == userId).ToListAsync();
        var tier = EffectiveTierCalculator.Compute(purchases);
        return tier is EffectiveTier.Tier2 or EffectiveTier.Tier3
            ? (true, null)
            : (false, "Interview practice is part of Silver.");
    }

    private static Task<int> UsedSinceAsync(AppDbContext db, Guid userId, DateTime now)
    {
        var since = now.AddHours(-24);
        return db.InterviewPracticeUsages.CountAsync(u => u.UserId == userId && u.CreatedAt > since);
    }
}
