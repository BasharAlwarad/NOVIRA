'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { verifyCheckoutSession } from '@/lib/api/purchases';
import { verifySuccessFeeSession } from '@/lib/api/tier3';
import type { PurchaseTier, VerifySessionResponse } from '@/lib/contracts/purchases';
import { EditableProfileSection } from '@/components/editable-profile-section';
import { AccountShell } from '@/components/account/account-shell';
import { useAccount } from '@/hooks/useAccount';
import { localizedHref, type Lang } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { ACCOUNT_MESSAGES, planName } from '@/lib/i18n/messages/account';

// Shown only for an account with no profile yet — i.e. someone who signed
// up directly via /signin without ever completing the assessment (see
// CLAUDE.md's "Sign-up UX" entry, 2026-08-28). Without this, ProfileSection
// below would just be ten "—" placeholders with no explanation, which reads
// as broken rather than as a genuinely empty, expected state.
function NoProfileBanner() {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  return (
    <section className="rounded-3xl border border-emerald-200 bg-emerald-50/40 p-5">
      <h2 className="text-sm font-semibold text-emerald-900">{t.welcomeTitle}</h2>
      <p className="mt-1 text-sm leading-6 text-emerald-800">
        {t.welcomeBody}
      </p>
      <Link
        href={localizedHref('/assessment', lang)}
        className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
      >
        {t.takeAssessment}
      </Link>
    </section>
  );
}

// The "Payment confirmed" line shown after a Stripe redirect back here —
// names the plan the way the rest of the app does (Bronze/Silver/Gold) and
// says until when it's paid for (Gold: when the next monthly fee is due).
function checkoutConfirmation(result: VerifySessionResponse, lang: Lang): string {
  const until = result.accessUntil
    ? new Date(result.accessUntil).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;
  // e.g. "active until 4 January 2027" / Gold: "next monthly fee is due on …"
  const kind = result.alreadyProcessed ? 'already' : result.renewed ? 'renewed' : 'new';
  return ACCOUNT_MESSAGES[lang].checkout(
    kind,
    planName(result.effectiveTier, lang),
    until,
    result.effectiveTier === 'Tier3'
  );
}

// The Profile tab — /account itself. Split from one long page into four
// routes on 2026-12-03 (Profile, /account/documents, /account/messages,
// /account/plan; see AccountShell for the reasoning). Still the landing
// page for every Stripe Payment Link's success redirect, so the two
// checkout-verification effects below stay here.
export default function AccountPage() {
  const router = useRouter();
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  const accountHref = localizedHref('/account', lang);
  const { state, reload } = useAccount();
  const [justUpdated, setJustUpdated] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<{ text: string; isError: boolean } | null>(
    null
  );

  // Documents used to be a section further down this page, reached via
  // /account#documents — that link may still exist in older messages or
  // bookmarks, so forward it to the Documents tab.
  useEffect(() => {
    if (window.location.hash === '#documents') {
      router.replace(localizedHref('/account/documents', lang));
    }
  }, [router, lang]);

  // Landed here from /assessment/edit's redirectTo="/account?updated=1" —
  // read directly off window.location rather than useSearchParams() to
  // avoid needing a <Suspense> boundary just for this. Cleared from the URL
  // immediately so a refresh doesn't keep re-showing the banner.
  useEffect(() => {
    // One-time sync from an external, client-only source (the URL) on
    // mount — same pattern as assessment/result/page.tsx's own load.
    if (new URLSearchParams(window.location.search).get('updated') === '1') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setJustUpdated(true);
      router.replace(accountHref);
    }
  }, [router, accountHref]);

  // Lands here from a Stripe Payment Link's "after payment" redirect
  // (configured per-tier in the Stripe dashboard, not in this app) —
  // ?checkout_session={CHECKOUT_SESSION_ID}. Verified server-side before any
  // access is granted (see PurchasesEndpoints.cs's comment on why this
  // exists instead of a webhook). The tier itself comes from a &tier=
  // param on the redirect URL, defaulting to Tier1 for backward
  // compatibility with the existing Tier 1 Payment Link (created before
  // this param existed) — any newly created Payment Link (Tier2+) should
  // include &tier=Tier2 etc. in its configured redirect URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('checkout_session');
    if (!sessionId) return;

    const tierParam = params.get('tier');
    const tier: PurchaseTier = tierParam === 'Tier2' || tierParam === 'Tier3' ? tierParam : 'Tier1';

    router.replace(accountHref);

    verifyCheckoutSession({ tier, sessionId })
      // Refresh the account first, then show the confirmation, so the
      // message never sits next to the old tier ("Plan · Free") for the
      // second the refresh takes.
      .then(async (result) => {
        await reload();
        setCheckoutMessage({
          text: checkoutConfirmation(result, lang),
          isError: false,
        });
      })
      .catch((err) => {
        setCheckoutMessage({
          text: err instanceof Error ? err.message : t.paymentVerifyFailed,
          isError: true,
        });
      });
  }, [router, reload, accountHref, lang, t]);

  // The Tier 3 success-fee Payment Link's own redirect — a deliberately
  // distinct query param (success_fee_session) from the checkout_session
  // effect above, so the two can never be confused with each other. Doesn't
  // need to re-fetch the whole account (unlike the tier-unlock case above),
  // since the success fee doesn't change effectiveTier — only the Tier 3
  // case itself, which Tier3RequestCard already self-fetches.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('success_fee_session');
    if (!sessionId) return;

    router.replace(accountHref);

    verifySuccessFeeSession(sessionId)
      .then(() => {
        setCheckoutMessage({ text: t.successFeeConfirmed, isError: false });
      })
      .catch((err) => {
        setCheckoutMessage({
          text: err instanceof Error ? err.message : t.paymentVerifyFailed,
          isError: true,
        });
      });
  }, [router, accountHref, t]);

  return (
    <AccountShell
      active="profile"
      state={state}
      notices={
        <>
          {justUpdated && (
            <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {t.profileUpdated}
            </p>
          )}
          {checkoutMessage && (
            <p
              className={`mt-4 rounded-2xl px-4 py-2.5 text-sm font-medium ${
                checkoutMessage.isError ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {checkoutMessage.text}
            </p>
          )}
        </>
      }
    >
      {(account) => (
        <>
          {!account.profileUpdatedAt && <NoProfileBanner />}
          <EditableProfileSection account={account} />
        </>
      )}
    </AccountShell>
  );
}
