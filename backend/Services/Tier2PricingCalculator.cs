using Novira.Backend.Models;

namespace Novira.Backend.Services;

// Tier 2's carry-up discount — the one missing scenario from
// Tier3PricingCalculator.cs's own pattern: a user who already paid Tier1
// pays the Tier1 credit less for Tier2, so the lifetime total stays the
// same (Tier1 + Tier2's discount) either way it's reached. Stateless and
// recomputed from the Purchase ledger, same "recompute from source of
// truth" discipline Tier3PricingCalculator and EffectiveTierCalculator
// already follow. Unlike Tier3, this is never frozen onto a case record —
// Tier2 stays self-checkout with no agreement step, so the expected amount
// is just recomputed at verify-session time.
//
// Monthly-access restructure (docs/product/Monetization-Strategy.md §4.2e, 2026-11-30)
// — the carry-up is a ONE-TIME credit at the moment of this charge, not an
// ongoing discount tied to keeping Tier1 separately renewed forever: this
// function just checks, every time it's called, whether an active
// (unexpired) Tier1 purchase exists *right now* and discounts by its
// *actual paid amount* (not a hardcoded constant — resilient to Tier1's
// own price changing later) if so. That one stateless rule is sufficient
// to produce every behavior already decided: a genuine Tier1→Tier2 upgrade
// gets the discount; a later Tier2 renewal doesn't (because nobody keeps
// separately renewing a redundant Tier1 once Tier2 already includes it —
// there's no special "was this an upgrade or a renewal" flag needed, the
// discount simply isn't there to find once Tier1 lapses, which is the
// normal case). If a user genuinely does keep Tier1 active in parallel,
// the discount would keep applying too — an edge case, not a bug, since
// the rule is intentionally this simple rather than tracking upgrade
// history separately.
public static class Tier2PricingCalculator
{
    // Cut 2026-11-12 (docs/product/Monetization-Strategy.md §4.2c), then moved to a
    // monthly price 2026-11-30 (§4.2e) — Tier1's own price (€5) is
    // unchanged from Phase 1, only Tier2's full price dropped (€40 → €20)
    // as part of the move to monthly billing.
    public const int FullTier2Eur = 20;

    public static int GetExpectedAmountEur(IEnumerable<Purchase> purchases)
    {
        var now = DateTime.UtcNow;
        var activeTier1Purchases = purchases
            .Where(p => p.Tier == PurchaseTier.Tier1 && p.Status == PurchaseStatus.Paid
                && (p.ExpiresAt is null || p.ExpiresAt > now))
            .ToList();

        if (activeTier1Purchases.Count == 0)
        {
            return FullTier2Eur;
        }

        var credit = activeTier1Purchases.Max(p => p.AmountEur);
        return Math.Max(FullTier2Eur - credit, 0);
    }
}
