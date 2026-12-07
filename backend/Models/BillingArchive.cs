namespace Novira.Backend.Models;

// Billing records kept after an account is deleted (added 2026-12-04).
// Deleting a User cascades to its Purchases and Tier3Case, but German law
// keeps billing records for 8 years (§147 AO, §14b UStG), so
// AccountDeletionHelper copies them here first, in the same SaveChanges as
// the deletion. No FK to User — these deliberately outlive it. Only what
// bookkeeping and the contract need is copied: no profile, documents,
// messages or match data. FormerUserId only groups one person's records
// together; it points at nothing once the account is gone.
//
// Purged by BillingArchiveService once RetainUntil has passed (end of the
// 8th calendar year after the record's year). Whether 8 years is the right
// period for each record type, and whether Stripe's own records would
// suffice, is still a question for the tax adviser (docs/legal/Legal.md §2).
public class ArchivedPurchase
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid FormerUserId { get; set; }
    public required string Email { get; set; }
    public required Guid PurchaseId { get; set; }
    public required PurchaseTier Tier { get; set; }
    public required int AmountEur { get; set; }
    public required string StripeSessionId { get; set; }
    public string? StripeInvoiceId { get; set; }
    public required PurchaseStatus Status { get; set; }
    public required DateTime PaidAt { get; set; }
    public DateTime? RefundedAt { get; set; }
    public DateTime ArchivedAt { get; set; } = DateTime.UtcNow;
    public required DateTime RetainUntil { get; set; }
}

// A signed Tier 3 agreement (the contract behind the Gold payments). Only
// signed ones are kept — a sent-but-never-signed draft isn't a contract.
public class ArchivedTier3Agreement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid FormerUserId { get; set; }
    public required string Email { get; set; }
    public required Guid Tier3CaseId { get; set; }
    public DesiredPath? Path { get; set; }
    public int? MonthlyAmountEur { get; set; }
    public required string AgreementText { get; set; }
    public DateTime? AgreementSentAt { get; set; }
    public required DateTime SignedAt { get; set; }
    public string? SignedFullName { get; set; }
    // Kept as part of the signature evidence, like the name and time.
    public string? SignerIp { get; set; }
    public DateTime? SuccessFeePaidAt { get; set; }
    public Tier3CaseStatus FinalStatus { get; set; }
    public DateTime ArchivedAt { get; set; } = DateTime.UtcNow;
    public required DateTime RetainUntil { get; set; }
}
