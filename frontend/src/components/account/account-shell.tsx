'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { cancelAccountDeletion } from '@/lib/api/account';
import { listMyDocuments } from '@/lib/api/documents';
import { listMyMessages } from '@/lib/api/messages';
import type { Account, EffectiveTier } from '@/lib/contracts/account';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { ACCOUNT_MESSAGES, planName } from '@/lib/i18n/messages/account';
import { formatLocalDate } from '@/lib/i18n/messages/matches';
import type { AccountPageState } from '@/hooks/useAccount';
import { AccessStatus } from '@/components/access-status';
import { Tier3RequestCard } from '@/components/tier3-request';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { countDocumentsNeedingAttention } from '@/components/account/documents-section';

export type AccountTab = 'profile' | 'documents' | 'messages' | 'plan';


// Shown instead of banner-and-continue — found while building this: the
// backend doesn't actually block normal account access during the 7-day
// window (only the eventual sweep enforces anything), so this is honest
// communication + a fast path to cancel, not a hard gate. Lives in the
// shell (moved 2026-12-03) so it shows on every account tab, not just one.
function PendingDeletionBanner({ scheduledFor }: { scheduledFor: string }) {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCancel = async () => {
    setCancelling(true);
    setError(null);
    try {
      await cancelAccountDeletion();
      window.location.reload();
    } catch {
      setError(t.cancelFailed);
      setCancelling(false);
    }
  };

  return (
    <section className="rounded-3xl border border-red-200 bg-red-50/60 p-5">
      <h2 className="text-sm font-semibold text-red-900">{t.deletionTitle}</h2>
      <p className="mt-1 text-sm leading-6 text-red-800">
        {t.deletionBody} <strong>{formatLocalDate(new Date(scheduledFor), lang, true)}</strong>.{' '}
        {t.changedMind}
      </p>
      <button
        type="button"
        onClick={handleCancel}
        disabled={cancelling}
        className="mt-3 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {cancelling ? t.cancelling : t.cancelDeletion}
      </button>
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </section>
  );
}

// The tab row. Sticky directly under SiteNav (whose own height varies with
// screen width, so it's measured rather than hard-coded) — the Profile tab
// is a long form, and switching tabs should never mean scrolling back up
// first. z-30: below the nav (z-50) and the floating contact button
// (z-40), the same notch the Profile page's bottom Save bar uses
// (novira-ui-patterns' fixed-position map).
function AccountTabs({
  active,
  effectiveTier,
  documentsNeedingAttention,
}: {
  active: AccountTab;
  effectiveTier: EffectiveTier;
  documentsNeedingAttention?: number;
}) {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  const [stickyTop, setStickyTop] = useState(0);
  const [hasUnread, setHasUnread] = useState(false);
  const [fetchedDocsNeedingAttention, setFetchedDocsNeedingAttention] = useState(0);

  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const update = () => setStickyTop(header.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // On the Messages tab itself the panel marks everything read, so a dot
    // there would only ever be stale.
    if (active === 'messages') return;
    listMyMessages()
      .then((messages) => setHasUnread(messages.some((message) => message.readAt === null)))
      .catch(() => {});
  }, [active]);

  useEffect(() => {
    // The Documents tab passes its own live count instead (it re-fetches
    // after every upload), so no need to fetch the list twice there.
    if (documentsNeedingAttention !== undefined) return;
    listMyDocuments()
      .then((documents) =>
        setFetchedDocsNeedingAttention(countDocumentsNeedingAttention(documents))
      )
      .catch(() => {});
  }, [documentsNeedingAttention]);

  const docsCount = documentsNeedingAttention ?? fetchedDocsNeedingAttention;

  const tabs: { key: AccountTab; label: ReactNode; href: string; badge?: ReactNode }[] = [
    { key: 'profile', label: t.tabs.profile, href: localizedHref('/account', lang) },
    {
      key: 'documents',
      label: t.tabs.documents,
      href: localizedHref('/account/documents', lang),
      badge:
        docsCount > 0 ? (
          <span
            className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800"
            aria-label={t.docsNeedLook(docsCount)}
          >
            {docsCount}
          </span>
        ) : undefined,
    },
    {
      key: 'messages',
      label: t.tabs.messages,
      href: localizedHref('/account/messages', lang),
      badge:
        hasUnread && active !== 'messages' ? (
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-label={t.newMessage} />
        ) : undefined,
    },
    // The tier name drops on phones — four tabs with it measured 405px in
    // a 343px row at 375px wide (checked live), so the last tab clipped.
    {
      key: 'plan',
      label: (
        <>
          {t.tabs.plan}<span className="hidden sm:inline"> · {planName(effectiveTier, lang)}</span>
        </>
      ),
      href: localizedHref('/account/plan', lang),
    },
  ];

  return (
    <div
      style={{ top: stickyTop }}
      className="sticky z-30 -mx-4 mt-6 border-b border-slate-200 bg-slate-50/95 px-4 backdrop-blur sm:-mx-6 sm:px-6"
    >
      <nav aria-label={t.tabsLabel} className="flex gap-0.5 overflow-x-auto py-2 sm:gap-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const isActive = tab.key === active;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] font-semibold transition sm:px-3.5 sm:text-sm ${
                isActive ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
              {tab.badge}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

// The frame every /account tab shares (split into routes 2026-12-03, the
// founder's own ask — the single long page put Documents and Messages
// several screens below the fold, under the upgrade cards and the full
// profile form). Above the tabs, only what's genuinely urgent and shown
// on every tab: a pending deletion, access about to run out, and a Tier 3
// step the user has to take. The upgrade cards themselves live on the Plan
// tab now (option (a) of that discussion), with a small Upgrade link here
// so they stay one tap away for anyone not already on the top tier.
export function AccountShell({
  active,
  state,
  notices,
  documentsNeedingAttention,
  children,
}: {
  active: AccountTab;
  state: AccountPageState;
  notices?: ReactNode;
  documentsNeedingAttention?: number;
  children: (account: Account) => ReactNode;
}) {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      {/* At least a full screen tall (page speed, §1.6 item 7): the account
        and then its sections load in stages; this keeps the footer below the
        fold instead of being pushed down each time (measured: 0.55-0.73). */}
      <section className="mx-auto min-h-screen w-full max-w-2xl px-4 pb-16 pt-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-slate-950 sm:text-3xl">{t.title}</h1>
            {state.status === 'loaded' && (
              <p className="mt-2 break-all text-sm text-slate-600">{state.account.email}</p>
            )}
          </div>
          {state.status === 'loaded' && state.account.effectiveTier !== 'Tier3' && active !== 'plan' && (
            <Link
              href={localizedHref('/account/plan', lang)}
              className="shrink-0 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              {t.upgrade}
            </Link>
          )}
        </div>

        {notices}

        {state.status === 'loading' && <p className="mt-8 text-sm text-slate-500">{t.loading}</p>}

        {state.status === 'not-signed-in' && (
          <div className="mt-8 rounded-4xl border border-slate-200 bg-white p-8 text-center shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
            <p className="text-sm text-slate-600">{t.notSignedIn}</p>
            <Link
              href={localizedHref('/signin', lang)}
              className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              {t.signIn}
            </Link>
          </div>
        )}

        {state.status === 'error' && (
          <p className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
            {t.loadError}
          </p>
        )}

        {state.status === 'loaded' && (
          <>
            <div className="mt-4 space-y-4 empty:hidden">
              {state.account.deletionScheduledFor && (
                <PendingDeletionBanner scheduledFor={state.account.deletionScheduledFor} />
              )}
              <AccessStatus
                effectiveTier={state.account.effectiveTier}
                tierExpiresAt={state.account.tierExpiresAt}
                lapsedTier={state.account.lapsedTier}
                lapsedTierExpiresAt={state.account.lapsedTierExpiresAt}
                lang={lang}
              />
              {active !== 'plan' && (
                <Tier3RequestCard effectiveTier={state.account.effectiveTier} compact placement="action-only" />
              )}
            </div>

            <AccountTabs
              active={active}
              effectiveTier={state.account.effectiveTier}
              documentsNeedingAttention={documentsNeedingAttention}
            />

            <div className="mt-6 space-y-6">{children(state.account)}</div>
          </>
        )}
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
