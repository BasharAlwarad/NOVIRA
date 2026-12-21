import Link from 'next/link';
import { TrackOnce } from '@/components/track-once';
import { isTier1PurchaseEnabled, TIER1_PRICE_EUR } from '@/lib/tier-pricing';
import type { EffectiveTier } from '@/lib/contracts/account';
import { localizedHref, type Lang } from '@/lib/i18n';
import { formatLocalDate, MATCH_BANNER_MESSAGES } from '@/lib/i18n/messages/matches';

// B3 free trial (decided 2026-12-07, built 2026-12-09): every new account
// gets 14 days of Bronze from its first sign-in, no card. The backend keeps
// effectiveTier paid-only, so a trial user is 'Free' here and is told apart
// by trialEndsAt. Inline, same banner shape as AccessStatus (no floating
// element — novira-ui-patterns §1).
export function TrialStatus({
  effectiveTier,
  trialEndsAt,
  newSinceTrialCount,
  placement = 'matches',
  lang = 'en',
}: {
  effectiveTier: EffectiveTier;
  trialEndsAt?: string | null;
  newSinceTrialCount?: number | null;
  placement?: 'matches' | 'account';
  lang?: Lang;
}) {
  const m = MATCH_BANNER_MESSAGES[lang];
  if (effectiveTier !== 'Free' || !trialEndsAt) return null;

  const now = new Date();
  const endsAt = new Date(trialEndsAt);
  const msLeft = endsAt.getTime() - now.getTime();

  if (msLeft > 0) {
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    const date = formatLocalDate(endsAt, lang, false);
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700">
        <p className="font-semibold text-emerald-800">
          {m.trialLeft(daysLeft, date)}
        </p>
        <p className="mt-1">
          {placement === 'matches' ? m.trialOpenMatches : m.trialOpenAccount}
          {m.trialNoCard}
        </p>
      </div>
    );
  }

  if (placement !== 'matches' || !newSinceTrialCount) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700">
      <TrackOnce event="Trial ended seen" />
      <span>
        {newSinceTrialCount === 1 ? m.trialNewOne : m.trialNewMany(newSinceTrialCount)} {m.trialKept}
      </span>
      {isTier1PurchaseEnabled() && (
        <Link
          href={localizedHref('/plans/tier-1', lang)}
          className="shrink-0 rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
        >
          {m.trialSeeAll(TIER1_PRICE_EUR)}
        </Link>
      )}
    </div>
  );
}
