namespace Novira.Backend.Models;

// A Stripe checkout session that Stripe confirmed as PAID, but that
// POST /purchases/verify-session refused to record as a Purchase (no
// agreement, unsigned agreement, or an amount mismatch). Added 2026-12-03
// after the founder's own Tier 3 test: a real (sandbox) EUR 50 charge was
// rejected and the only trace anywhere was a red line on the user's page —
// with a real customer that's money taken with nothing granted and nobody
// told. Each row is a to-do for the founder: grant access manually or
// refund in Stripe, then mark it resolved on /admin/revenue.
//
// Deliberately no FK to User, and the email is snapshotted: a charge that
// still needs a refund must not silently vanish if the account is deleted.
// UserId is null (since 2026-12-05) when the Stripe webhook couldn't tie the
// payment to any account at all — the email is then the payer's, from Stripe.
public class UnrecordedPayment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? UserId { get; set; }
    public required string UserEmail { get; set; }
    public required string StripeSessionId { get; set; }
    public required PurchaseTier Tier { get; set; }
    public long? AmountCents { get; set; }
    public string? Currency { get; set; }
    public required string Reason { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }
}
