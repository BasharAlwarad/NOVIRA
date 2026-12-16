'use client';

import { useEffect, useState } from 'react';
import {
  TIER1_PRICE_EUR,
  getTier2PriceEur,
  getTier3MonthlyDisplayEur,
  GOLD_PAYMENTS_ENABLED,
  isTier1PurchaseEnabled,
  isTier2PurchaseEnabled,
} from '@/lib/tier-pricing';
import { TierCard, bulletsFor } from '@/components/tier-card';
import { CollapsibleSection } from '@/components/collapsible-section';
import { fetchMyTier3Case } from '@/lib/api/tier3';
import type { EffectiveTier } from '@/lib/contracts/account';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { MATCH_BANNER_MESSAGES } from '@/lib/i18n/messages/matches';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';

const TIER_RANK: Record<EffectiveTier, number> = { Free: 0, Tier1: 1, Tier2: 2, Tier3: 3 };

// /matches only (2026-12-06, founder's call after an upsell study —
// contextual prompts beat a block shown on every visit; users learn to skip
// a promo that's always in the same place, NN/g "banner blindness"):
// - paying users never see this block on /matches (the Plan tab, the
//   "Upgrade →" link and contextual prompts on the match cards remain);
// - Free users see it open during their first week (first seen in this
//   browser) or right after paid access ended, otherwise collapsed to one
//   line with the prices;
// - an explicit open/close is remembered until something meaningful changes
//   (today: paid access ending — the signature below).
// Per browser, not per account (no account id on /matches): a long-time
// user on a new device gets the first-week view once more.
const FIRST_SEEN_KEY = 'novira.upgradeOptions.firstSeenAt';
const CHOICE_KEY = 'novira.upgradeOptions.choice';
const FIRST_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function readInitialOpen(signature: string, lapsed: boolean): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored = window.localStorage.getItem(CHOICE_KEY);
    if (stored) {
      const choice = JSON.parse(stored) as { open: boolean; signature: string };
      if (choice.signature === signature) return choice.open;
    }
    let firstSeen = Number(window.localStorage.getItem(FIRST_SEEN_KEY));
    if (!firstSeen) {
      firstSeen = Date.now();
      window.localStorage.setItem(FIRST_SEEN_KEY, String(firstSeen));
    }
    return lapsed || Date.now() - firstSeen < FIRST_WEEK_MS;
  } catch {
    return true; // storage blocked — fall back to the old always-open view
  }
}

function rememberChoice(open: boolean, signature: string) {
  try {
    window.localStorage.setItem(CHOICE_KEY, JSON.stringify({ open, signature }));
  } catch {
    // storage blocked — the choice just isn't remembered
  }
}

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
// On /matches this open-by-default rule was replaced 2026-12-06 — see the
// rules at the top of this file; the Plan tab keeps it.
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
  placement = 'plan',
  lapsedTierExpiresAt = null,
}: {
  effectiveTier: EffectiveTier;
  // 'plan' (the /account Plan tab — where users go on purpose): always open.
  // 'matches': the quieter rules above.
  placement?: 'plan' | 'matches';
  // When the user's last paid access ended (/matches response), if it did.
  lapsedTierExpiresAt?: string | null;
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
  const lang = useLang();
  const m = MATCH_BANNER_MESSAGES[lang];
  const bullets = bulletsFor(lang);
  const signature = `lapsed:${lapsedTierExpiresAt ?? 'none'}`;
  const [open, setOpen] = useState(() =>
    placement === 'plan' ? true : readInitialOpen(signature, lapsedTierExpiresAt !== null),
  );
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
  if (placement === 'matches' && rank > TIER_RANK.Free) {
    return null;
  }

  const monthly = [
    showTier1 && m.bronzeFrom(TIER1_PRICE_EUR),
    showTier2 && m.silverFrom(getTier2PriceEur(effectiveTier)),
    showTier3 && GOLD_PAYMENTS_ENABLED && m.goldFrom(getTier3MonthlyDisplayEur(effectiveTier)),
  ]
    .filter(Boolean)
    .join(' · ');
  // M1: Gold has no price while its payments are off, so it sits after "per month".
  const summary = [monthly && m.perMonthSummary(monthly), showTier3 && !GOLD_PAYMENTS_ENABLED && m.goldOnRequestSummary]
    .filter(Boolean)
    .join(' · ');

  return (
    <CollapsibleSection
      title={m.upgradeTitle}
      collapsedSummary={summary || undefined}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (placement === 'matches') rememberChoice(next, signature);
      }}
    >
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 sm:pb-0">
        {showTier1 && (
          <TierCard
            variant="bronze"
            lang={lang}
            price={PLANS_MESSAGES[lang].perMonth(TIER1_PRICE_EUR)}
            priceEgpEur={TIER1_PRICE_EUR}
            bullets={[
              totalMatchCount !== undefined && totalMatchCount > 0
                ? m.allMatchesBullet(totalMatchCount)
                : bullets.bronze[0],
              ...bullets.bronzeTail,
            ]}
            href={localizedHref('/plans/tier-1', lang)}
            fixedWidth
          />
        )}

        {showTier2 && (
          <TierCard
            variant="silver"
            lang={lang}
            price={PLANS_MESSAGES[lang].perMonth(getTier2PriceEur(effectiveTier))}
            priceEgpEur={getTier2PriceEur(effectiveTier)}
            bullets={bullets.silver}
            href={localizedHref('/plans/tier-2', lang)}
            fixedWidth
          />
        )}

        {showTier3 && (
          <TierCard
            variant="gold"
            lang={lang}
            price={
              GOLD_PAYMENTS_ENABLED
                ? m.goldFromPrice(getTier3MonthlyDisplayEur(effectiveTier))
                : PLANS_MESSAGES[lang].goldOnRequest
            }
            priceEgpEur={GOLD_PAYMENTS_ENABLED ? getTier3MonthlyDisplayEur(effectiveTier) : undefined}
            bullets={bullets.gold}
            href={localizedHref('/plans/tier-3', lang)}
            fixedWidth
          />
        )}
      </div>
    </CollapsibleSection>
  );
}
