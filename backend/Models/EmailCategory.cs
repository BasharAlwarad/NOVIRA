namespace Novira.Backend.Models;

/// <summary>
/// G6 (2026-12-21): the kinds of notification email a user can turn off one
/// by one (User.EmailOptOut). Stored as an int of flags: only append new
/// members, with new powers of two.
/// </summary>
[Flags]
public enum EmailCategory
{
    None = 0,
    AccessExpiry = 1,    // Bronze/Silver ends soon / has ended
    PaymentProblem = 2,  // paid but not recorded; Gold fee overdue
    CvDelivered = 4,     // CV / cover letter delivered
    WeeklyDigest = 8,    // new matches this week
}
