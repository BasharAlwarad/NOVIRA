namespace Novira.Backend.Models;

// The three paid tiers — see docs/product/Monetization-Strategy.md §4.1 for the current
// scope/price of each (deliberately not restated here or anywhere in code
// comments, since it's been revised five times already; this enum only
// needs to distinguish which tier a purchase was for, not what it costs).
// Postgres-int-backed (EF's default for enums) — append only, never
// reorder or insert mid-list, same discipline as OpportunitySource.
public enum PurchaseTier
{
    Tier1,
    Tier2,
    Tier3,
}

// A purchase row is only ever created *after* a payment is verified server-
// side against Stripe (see the checkout-session-verification endpoint) —
// there's no "Pending" status, unlike UserDocument's review pipeline, since
// nothing here needs human review before it counts. Refunded is the one
// exception to "immutable once created": a Tier 3 refund flips this in
// place rather than deleting the row, since the row itself (which tier, how
// much, when) is what "drops back to Tier 1 level" (see EffectiveTier
// below) needs to reason about — deleting it would lose that history.
public enum PurchaseStatus
{
    Paid,
    Refunded,
}

// One row per real, verified payment — an append-mostly ledger, not a
// mutable "current tier" flag on User. A user's actual unlock level is
// always computed from this table (see EffectiveTier.Compute), the same
// "recompute from source of truth" discipline already used for the
// Verified* profile fields (DocumentsAdminEndpoints.cs's
// RecomputeVerifiedData) — avoids a stored flag ever drifting out of sync
// with what was actually paid, and doubles as the real conversion-tracking
// data docs/product/Monetization-Strategy.md §4.3 asked for, with no separate analytics
// table needed.
public class Purchase
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required PurchaseTier Tier { get; set; }
    public required int AmountEur { get; set; }

    // The Stripe Checkout Session ID this purchase was verified against.
    // Unique — this is what stops a successful payment's redirect URL from
    // being replayed to unlock a second time (either the same account
    // twice, or a different account entirely). See the verification
    // endpoint for how this gets checked before a row is ever inserted.
    public required string StripeSessionId { get; set; }

    public PurchaseStatus Status { get; set; } = PurchaseStatus.Paid;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? RefundedAt { get; set; }

    // The monthly-access restructure (docs/product/Monetization-Strategy.md §4.2e,
    // 2026-11-30) — a purchase now grants access for one month, not
    // forever. Nullable, not required, deliberately: every purchase made
    // before this field existed has no sensible value to backfill, and
    // NULL means "never expires" here, grandfathering every pre-existing
    // real purchase (seeded personas, the founder's own account) at its
    // old permanent-access behavior rather than silently locking them out
    // the moment this ships. Every NEW purchase going forward sets this
    // explicitly (see PurchasesEndpoints.cs) — NULL is a legacy state, not
    // something new code is meant to produce.
    public DateTime? ExpiresAt { get; set; }

    // Added 2026-11-12 (tier-journey study) — the real, tracked trigger for
    // "a paid purchase happened, someone should check this user's profile
    // answers for mistakes" that was previously just an unwritten intention
    // with no mechanism behind it at all (flagged as an open build item in
    // docs/product/Monetization-Strategy.md since 2026-09-27). Deliberately per-purchase,
    // not a single "last reviewed" timestamp on User — a user can buy into
    // multiple tiers over time, and each new purchase is its own reason to
    // look again, not something one past review should silently cover
    // forever. Null means "not yet reviewed by an admin."
    public DateTime? ReviewedAt { get; set; }

    // The Stripe post-payment invoice for this payment (added 2026-12-04,
    // when invoice creation was turned on for every Payment Link). Null for
    // payments made before that — those have no invoice. Stripe issues and
    // numbers the invoice; NOVIRA only keeps the id to link to it.
    public string? StripeInvoiceId { get; set; }
}
