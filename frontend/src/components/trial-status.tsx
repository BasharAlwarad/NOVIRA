import Link from 'next/link';
import { isTier1PurchaseEnabled, TIER1_PRICE_EUR } from '@/lib/tier-pricing';
import type { EffectiveTier } from '@/lib/contracts/account';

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
}: {
  effectiveTier: EffectiveTier;
  trialEndsAt?: string | null;
  newSinceTrialCount?: number | null;
  placement?: 'matches' | 'account';
}) {
  if (effectiveTier !== 'Free' || !trialEndsAt) return null;

  const now = new Date();
  const endsAt = new Date(trialEndsAt);
  const msLeft = endsAt.getTime() - now.getTime();

  if (msLeft > 0) {
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    const date = endsAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700">
        <p className="font-semibold text-emerald-800">
          Bronze free trial: {daysLeft} day{daysLeft === 1 ? '' : 's'} left (until {date})
        </p>
        <p className="mt-1">
          {placement === 'matches' ? 'All your matches are open. ' : 'All your matches are open on the matches page. '}
          No card needed; the trial ends by itself. Matches you save or apply to stay visible after it ends.
        </p>
      </div>
    );
  }

  if (placement !== 'matches' || !newSinceTrialCount) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700">
      <span>
        {newSinceTrialCount === 1
          ? '1 new match since your free trial ended.'
          : `${newSinceTrialCount} new matches since your free trial ended.`}{' '}
        Matches you saved or applied to are still here.
      </span>
      {isTier1PurchaseEnabled() && (
        <Link
          href="/plans/tier-1"
          className="shrink-0 rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
        >
          See them all — €{TIER1_PRICE_EUR}/month
        </Link>
      )}
    </div>
  );
}
