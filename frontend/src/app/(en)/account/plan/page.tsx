'use client';

import Link from 'next/link';
import { TrialStatus } from '@/components/trial-status';
import type { Account, EffectiveTier } from '@/lib/contracts/account';
import { TierUpgradeOptions } from '@/components/tier-upgrade-options';
import { Tier3RequestCard } from '@/components/tier3-request';
import { TierBadge } from '@/components/tier-badge';
import { EFFECTIVE_TIER_ICON_CONFIG } from '@/components/current-tier-badge';
import { AccountShell } from '@/components/account/account-shell';
import { useAccount } from '@/hooks/useAccount';
import { PaymentsList } from '@/components/account/payments-list';

const PLAN_DETAILS: Record<EffectiveTier, { name: string; summary: string }> = {
  Free: { name: 'Free', summary: 'One match unlocked, the rest previewed.' },
  Tier1: { name: 'Bronze', summary: 'Every match for your profile, each checked against its stated requirements.' },
  Tier2: { name: 'Silver', summary: 'Everything in Bronze, plus CVs & cover letters and direct team messaging.' },
  Tier3: { name: 'Gold', summary: 'Full application help, under your signed agreement.' },
};

function formatFullDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function CurrentPlanCard({ account }: { account: Account }) {
  const details = PLAN_DETAILS[account.effectiveTier];
  const badge = EFFECTIVE_TIER_ICON_CONFIG[account.effectiveTier];
  return (
    <section className="flex items-start gap-3 rounded-3xl border border-slate-200 bg-white p-5">
      <TierBadge icon={badge.icon} variant={badge.variant} size="xs" />
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-slate-900">Your plan: {details.name}</h2>
        <p className="mt-1 text-sm text-slate-600">{details.summary}</p>
        {account.tierExpiresAt && account.effectiveTier !== 'Free' && account.effectiveTier !== 'Tier3' && (
          <p className="mt-1 text-xs text-slate-500">
            Access runs until {formatFullDate(account.tierExpiresAt)} — not auto-renewing.
          </p>
        )}
        <Link
          href="/#services"
          className="mt-2 inline-block text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
        >
          Compare all plans
        </Link>
      </div>
    </section>
  );
}

// The Plan tab (added 2026-12-03 when /account split into tabs — see
// AccountShell). Holds what used to sit at the very top of /account: the
// Tier 3 case status and the Bronze/Silver/Gold upgrade cards, so they no
// longer push Documents and Messages several screens down. Anything that
// needs the user to act (sign, pay, renew) still shows above the tabs on
// every tab, via AccountShell.
export default function AccountPlanPage() {
  const { state } = useAccount();

  return (
    <AccountShell active="plan" state={state}>
      {(account) => (
        <>
          <CurrentPlanCard account={account} />
          <TrialStatus effectiveTier={account.effectiveTier} trialEndsAt={account.trialEndsAt} placement="account" />
          <Tier3RequestCard effectiveTier={account.effectiveTier} compact placement="standalone" />
          <TierUpgradeOptions effectiveTier={account.effectiveTier} />
          <PaymentsList />
        </>
      )}
    </AccountShell>
  );
}
