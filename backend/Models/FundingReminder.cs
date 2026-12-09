namespace Novira.Backend.Models;

// G16: a signed-in user asked to be reminded before a funding option's next
// deadline. FundingId is a FundingCatalog id (the catalog lives in code, so
// no FK). The reminder itself is sent once per deadline by ReminderService
// and recorded in SentReminder, like the match deadline reminder.
public class FundingReminder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required string FundingId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
