namespace Novira.Backend.Models;

// One row per time-based reminder already sent (ReminderService, added
// 2026-12-03 — docs/engineering/studies/Automated-Messages-Study.md Phase 2). The unique index on
// (UserId, Kind, DueAt) is what makes "each reminder once per purchase"
// hold even though the job re-checks every hour: DueAt is the access end
// date (or overdue date) the reminder was about, so a renewal — which
// produces a new end date — naturally gets its own fresh set of reminders.
public class SentReminder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required string Kind { get; set; }
    public required DateTime DueAt { get; set; }
    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}
