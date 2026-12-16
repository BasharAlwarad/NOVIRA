import { CardDeclinedNote } from '@/components/payment-help';
import {
  getTier1PaymentLink,
  getTier2PaymentLink,
  getTier2PriceEur,
  isTier1PurchaseEnabled,
  isTier2PurchaseEnabled,
  TIER1_PRICE_EUR,
} from '@/lib/tier-pricing';
import type { EffectiveTier } from '@/lib/contracts/account';
import type { Lang } from '@/lib/i18n';
import { formatLocalDate, MATCH_BANNER_MESSAGES } from '@/lib/i18n/messages/matches';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';

// The monthly-access restructure's in-app expiry reminder
// (docs/product/Monetization-Strategy.md §4.2e — "a banner shown on page load when
// access is near/past expiry, not a proactive push"). Phase 1 built the
// core banner for Bronze and Phase 2 extended it to Silver, but neither
// actually gated it on "near" — it rendered for the entire active period,
// from day one of a fresh purchase through to expiry, which is a status
// display, not a reminder. Phase 5 adds the real near-expiry threshold
// (REMINDER_THRESHOLD_DAYS) and makes this a shared component so it can
// render on /matches too, not just /account: a Tier1/2 user who mostly
// lives on /matches previously had no way to see this reminder at all
// unless they happened to visit /account specifically.
//
// A second, real gap found while building this: once a purchase actually
// lapses, EffectiveTierCalculator.Compute() drops the user to Free (their
// current, real tier) — so the "past expiry" half of the design was
// unreachable through tierExpiresAt alone, which only ever reports the
// CURRENT effective tier's expiry (null the moment it's Free). The
// backend's separate lapsedTier/lapsedTierExpiresAt fields (see
// EffectiveTierCalculator.ComputeLapsedTier) cover exactly that: the most
// recently lapsed Tier1/2 purchase, reported only while recent enough to
// matter.
//
// Gold/Tier3 still doesn't render here — it has its own overdue/renewal
// notice inside Tier3RequestCard instead (Phase 4), which already covers
// the in-progress-case scenario Tier3 actually cares about; a bare
// days-left countdown here wouldn't say anything Tier3RequestCard doesn't
// already say better. Renewing Silver always uses the plain full-price
// link, never the Tier1-carry-up link — getTier2PaymentLink/
// tier2HasCarryUpDiscount already key off the *current* effectiveTier,
// which is 'Tier2' for someone renewing (not 'Tier1'), so this falls out
// of the existing helpers for free with no special-casing needed here.
const REMINDER_THRESHOLD_DAYS = 7;

function tierDisplayName(tier: 'Tier1' | 'Tier2', lang: Lang): string {
  const labels = PLANS_MESSAGES[lang].tierLabel;
  return tier === 'Tier1' ? labels.bronze : labels.silver;
}

function renewalFor(tier: 'Tier1' | 'Tier2') {
  return tier === 'Tier1'
    ? { enabled: isTier1PurchaseEnabled(), link: getTier1PaymentLink(), priceEur: TIER1_PRICE_EUR }
    : { enabled: isTier2PurchaseEnabled(), link: getTier2PaymentLink(tier), priceEur: getTier2PriceEur(tier) };
}

function Banner({
  message,
  expired,
  renewal,
  lang,
}: {
  message: string;
  expired: boolean;
  renewal: { enabled: boolean; link: string; priceEur: number };
  lang: Lang;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm ${
        expired ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      <div>
        <p>{message}</p>
        {renewal.enabled && <CardDeclinedNote className="mt-1" lang={lang} />}
      </div>
      {renewal.enabled && (
        <a
          href={renewal.link}
          className="shrink-0 rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
        >
          {MATCH_BANNER_MESSAGES[lang].renew(renewal.priceEur)}
        </a>
      )}
    </div>
  );
}

export function AccessStatus({
  effectiveTier,
  tierExpiresAt,
  lapsedTier,
  lapsedTierExpiresAt,
  lang = 'en',
}: {
  effectiveTier: EffectiveTier;
  tierExpiresAt: string | null;
  lapsedTier?: 'Tier1' | 'Tier2' | null;
  lapsedTierExpiresAt?: string | null;
  lang?: Lang;
}) {
  const m = MATCH_BANNER_MESSAGES[lang];
  const now = new Date();

  if ((effectiveTier === 'Tier1' || effectiveTier === 'Tier2') && tierExpiresAt) {
    const expiresAt = new Date(tierExpiresAt);
    const daysLeft = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    // Never actually <= 0 here in practice — a purchase this stale would
    // already have dropped effectiveTier to Free, see the lapsedTier
    // branch below — but kept as a defensive floor rather than assumed.
    if (daysLeft > REMINDER_THRESHOLD_DAYS) return null;
    const tierName = tierDisplayName(effectiveTier, lang);
    const formattedDate = formatLocalDate(expiresAt, lang, true);
    return (
      <Banner
        expired={daysLeft <= 0}
        renewal={renewalFor(effectiveTier)}
        lang={lang}
        message={daysLeft <= 0 ? m.expired(tierName) : m.endsOn(tierName, formattedDate, daysLeft)}
      />
    );
  }

  if (effectiveTier === 'Free' && lapsedTier && lapsedTierExpiresAt) {
    const expiredAt = new Date(lapsedTierExpiresAt);
    const daysSince = Math.floor((now.getTime() - expiredAt.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince > REMINDER_THRESHOLD_DAYS) return null;
    return (
      <Banner
        expired
        renewal={renewalFor(lapsedTier)}
        lang={lang}
        message={m.expired(tierDisplayName(lapsedTier, lang))}
      />
    );
  }

  return null;
}
