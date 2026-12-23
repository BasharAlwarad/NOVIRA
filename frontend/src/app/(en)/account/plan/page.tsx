'use client';

import { AccountSettingsSection } from '@/components/account/account-settings-section';
import { EmailPreferencesSection } from '@/components/account/email-preferences-section';
import Link from 'next/link';
import { TrialStatus } from '@/components/trial-status';
import type { Account } from '@/lib/contracts/account';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { ACCOUNT_MESSAGES, planName } from '@/lib/i18n/messages/account';
import { formatLocalDate } from '@/lib/i18n/messages/matches';
import { TierUpgradeOptions } from '@/components/tier-upgrade-options';
import { Tier3RequestCard } from '@/components/tier3-request';
import { TierBadge } from '@/components/tier-badge';
import { EFFECTIVE_TIER_ICON_CONFIG } from '@/components/current-tier-badge';
import { AccountShell } from '@/components/account/account-shell';
import { useAccount } from '@/hooks/useAccount';
import { PaymentsList } from '@/components/account/payments-list';

function CurrentPlanCard({ account }: { account: Account }) {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  const badge = EFFECTIVE_TIER_ICON_CONFIG[account.effectiveTier];
  return (
    <section className="flex items-start gap-3 rounded-3xl border border-slate-200 bg-white p-5">
      <TierBadge icon={badge.icon} variant={badge.variant} size="xs" />
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-slate-900">{t.yourPlan(planName(account.effectiveTier, lang))}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.planSummary[account.effectiveTier]}</p>
        {account.tierExpiresAt && account.effectiveTier !== 'Free' && account.effectiveTier !== 'Tier3' && (
          <p className="mt-1 text-xs text-slate-500">
            {t.accessUntil(formatLocalDate(new Date(account.tierExpiresAt), lang, true))}
          </p>
        )}
        <Link
          href={localizedHref('/#services', lang)}
          className="mt-2 inline-block text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
        >
          {t.comparePlans}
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
  const lang = useLang();

  return (
    <AccountShell active="plan" state={state}>
      {(account) => (
        <>
          <CurrentPlanCard account={account} />
          <TrialStatus effectiveTier={account.effectiveTier} trialEndsAt={account.trialEndsAt} placement="account" lang={lang} />
          <Tier3RequestCard effectiveTier={account.effectiveTier} compact placement="standalone" />
          <TierUpgradeOptions effectiveTier={account.effectiveTier} />
          <PaymentsList />
          <EmailPreferencesSection />
          <AccountSettingsSection />
        </>
      )}
    </AccountShell>
  );
}
