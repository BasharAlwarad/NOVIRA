'use client';

import { useEffect, useState } from 'react';
import {
  TIER1_PRICE_EUR,
  getTier2PriceEur,
  getTier3MonthlyDisplayEur,
  isTier1PurchaseEnabled,
  isTier2PurchaseEnabled,
} from '@/lib/tier-pricing';
import { TierCard, BRONZE_BULLETS_TAIL, SILVER_BULLETS, GOLD_BULLETS } from '@/components/tier-card';
import { CollapsibleSection } from '@/components/collapsible-section';
import { fetchMyTier3Case } from '@/lib/api/tier3';
import type { EffectiveTier } from '@/lib/contracts/account';

const TIER_RANK: Record<EffectiveTier, number> = { Free: 0, Tier1: 1, Tier2: 2, Tier3: 3 };

// The one shared "here's every tier still above you" component — replaces
// the old split where this only ever covered Bronze/Silver, with Gold
// handled as a separate, always-visible card rendered by Tier3RequestCard
// outside whatever collapsible section this lived in (found live
// 2026-11-27, founder screenshot: a brand-new Free user's /matches showed
// Gold, the priciest and most committal tier, as the ONLY visible upgrade
// option, with Bronze/Silver sitting hidden behind a click). Now a single
// component owns the full picture, collapsible shell included — every paid
// tier above the user's current one, Gold included, all shown together,
// open by default (the founder's own explicit call, same date: "the user
// should see the options first and then have the possibility to close
// it" — a deliberate reversal of the 2026-11-09 fix's "collapsed by
// default" choice) — so no tier can end up singled out above or below the
// others by accident, and every call site (currently /account, /matches)
// renders the exact same thing instead of hand-assembling the row and its
// own collapsible wrapper itself. Owning the collapsible shell internally
// also means the whole section — header included, not just the cards
// inside it — genuinely disappears once there's nothing left to offer
// (e.g. a real Tier 3 user), rather than leaving an empty "Upgrade
// options" header a caller would otherwise still render unconditionally.
//
// Self-fetches its own Tier 3 case state (same self-contained pattern
// Tier3RequestCard/MessagesPanel/CvGenerationPanel already use) purely to
// decide whether Gold's card belongs in this list at all: a user who
// already has a real Tier 3 case in progress sees that status elsewhere
// (Tier3RequestCard's own 'standalone' placement, rendered separately by
// each caller) and shouldn't also see a "Request full-service help" card
// here inviting them to request it again. Bronze/Silver never depend on
// this fetch — they render immediately regardless of how long it takes.
export function TierUpgradeOptions({
  effectiveTier,
  totalMatchCount,
}: {
  effectiveTier: EffectiveTier;
  // /matches-specific: lets Tier1's heading say "Unlock all 35 matches"
  // instead of a generic line, same specificity the old UnlockBanner had.
  // The real total (visible + blurred), not blurredCount alone — changed
  // 2026-11-01 alongside the Free-tier one-per-path change: this used to
  // add a hardcoded "+1" to blurredCount, assuming exactly one match was
  // ever already visible, which undercounted once Free tier could show up
  // to 2 (one per path). Omitted (e.g. on /account, where there's no match
  // count) falls back to generic copy.
  totalMatchCount?: number;
}) {
  const [tier3Loaded, setTier3Loaded] = useState(false);
  const [hasTier3Case, setHasTier3Case] = useState(false);

  useEffect(() => {
    fetchMyTier3Case()
      .then((result) => {
        setHasTier3Case(result !== null);
        setTier3Loaded(true);
      })
      .catch(() => setTier3Loaded(true));
  }, []);

  const rank = TIER_RANK[effectiveTier];
  const showTier1 = rank < TIER_RANK.Tier1 && isTier1PurchaseEnabled();
  const showTier2 = rank < TIER_RANK.Tier2 && isTier2PurchaseEnabled();
  const tier3Eligible = rank < TIER_RANK.Tier3;
  const showTier3 = tier3Eligible && tier3Loaded && !hasTier3Case;
  // Still waiting to learn whether Gold belongs in the list — if it's the
  // only tier that could possibly show, don't collapse the whole component
  // away yet (that would flash "nothing" then "a Gold card" a moment
  // later); once loaded, showTier3 above settles it either way.
  const tier3StillResolving = tier3Eligible && !tier3Loaded;

  if (!showTier1 && !showTier2 && !showTier3 && !tier3StillResolving) {
    return null;
  }

  return (
    <CollapsibleSection title="Upgrade options" defaultOpen={true}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
        {showTier1 && (
          <TierCard
            variant="bronze"
            price={`€${TIER1_PRICE_EUR}/month`}
            bullets={[
              totalMatchCount !== undefined && totalMatchCount > 0
                ? `Unlock all ${totalMatchCount} matches`
                : 'Unlock every match',
              ...BRONZE_BULLETS_TAIL,
            ]}
            href="/plans/tier-1"
            fixedWidth
          />
        )}

        {showTier2 && (
          <TierCard
            variant="silver"
            price={`€${getTier2PriceEur(effectiveTier)}/month`}
            bullets={SILVER_BULLETS}
            href="/plans/tier-2"
            fixedWidth
          />
        )}

        {showTier3 && (
          <TierCard
            variant="gold"
            price={`from €${getTier3MonthlyDisplayEur(effectiveTier)}/month`}
            bullets={GOLD_BULLETS}
            href="/plans/tier-3"
            fixedWidth
          />
        )}
      </div>
    </CollapsibleSection>
  );
}
