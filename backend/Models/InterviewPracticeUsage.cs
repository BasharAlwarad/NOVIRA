namespace Novira.Backend.Models;

// G15: one row per successful AI feedback call, only for the daily limit and
// the cost overview. The answer and the feedback are never stored.
public class InterviewPracticeUsage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required string QuestionId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long InputTokens { get; set; }
    public long OutputTokens { get; set; }
    public decimal EstimatedCostUsd { get; set; }
}
