using Novira.Backend.Models;

namespace Novira.Backend.Services;

// The server-side source of truth for what each tier costs, in whole
// euros — used only to validate that a Stripe Checkout Session's actual
// paid amount matches what we expect before ever trusting it (never trust
// the client to say how much was paid). Deliberately doesn't restate *why*
// these numbers were chosen — that reasoning lives in
// docs/product/Monetization-Strategy.md §4.1 and gets revised independently of this
// file; this is just the number this code needs in order to function.
//
// Neither the Tier2 nor the Tier3 entry below is actually read for that
// tier's own purchase verification — both need a per-user carry-up credit
// this flat dictionary can't express (Tier2PricingCalculator /
// Tier3PricingCalculator instead). Kept in sync anyway so this file never
// shows a stale number if something else ever reads it for display.
public static class TierPricing
{
    // Tier1/Tier2 cut 2026-11-12 (docs/product/Monetization-Strategy.md §4.2c) — early-
    // stage, deliberately low prices to build volume/trust toward the
    // higher tiers. All three moved to a monthly-access model 2026-11-30/
    // 12-01 (docs/product/Monetization-Strategy.md §4.2e) — Tier3's figure is now its
    // full monthly Document & Profile Support Fee (Tier3PricingCalculator.
    // FullGoldMonthlyEur), not the old one-time €500 upfront amount; the
    // University-only €2,000 success fee is still collected separately
    // (not through this same session-verification flow), once an
    // opportunity is actually secured. Real Stripe Payment Links still
    // need to be recreated at these amounts (founder's own action — see
    // CLAUDE.md's pre-deployment blockers) before this matches what
    // checkout actually charges.
    private static readonly Dictionary<PurchaseTier, int> AmountsEur = new()
    {
        [PurchaseTier.Tier1] = 5,
        [PurchaseTier.Tier2] = 20,
        [PurchaseTier.Tier3] = 50,
    };

    public static int GetExpectedAmountEur(PurchaseTier tier) => AmountsEur[tier];
}
