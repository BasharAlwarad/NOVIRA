'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { verifyCheckoutSession } from '@/lib/api/purchases';
import { verifySuccessFeeSession } from '@/lib/api/tier3';
import type { EffectiveTier } from '@/lib/contracts/account';
import type { PurchaseTier, VerifySessionResponse } from '@/lib/contracts/purchases';
import { EditableProfileSection } from '@/components/editable-profile-section';
import { AccountShell } from '@/components/account/account-shell';
import { useAccount } from '@/hooks/useAccount';

// Shown only for an account with no profile yet — i.e. someone who signed
// up directly via /signin without ever completing the assessment (see
// CLAUDE.md's "Sign-up UX" entry, 2026-08-28). Without this, ProfileSection
// below would just be ten "—" placeholders with no explanation, which reads
// as broken rather than as a genuinely empty, expected state.
function NoProfileBanner() {
  return (
    <section className="rounded-3xl border border-emerald-200 bg-emerald-50/40 p-5">
      <h2 className="text-sm font-semibold text-emerald-900">Welcome to NOVIRA</h2>
      <p className="mt-1 text-sm leading-6 text-emerald-800">
        You don&apos;t have a profile yet — that&apos;s fine, you can start uploading documents
        right away on the Documents tab. For matched opportunities tailored to your situation, take the free
        assessment whenever you&apos;re ready.
      </p>
      <Link
        href="/assessment"
        className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
      >
        Take the assessment
      </Link>
    </section>
  );
}

// The "Payment confirmed" line shown after a Stripe redirect back here —
// names the plan the way the rest of the app does (Bronze/Silver/Gold) and
// says until when it's paid for (Gold: when the next monthly fee is due).
const PLAN_NAMES: Record<EffectiveTier, string> = {
  Free: 'Free',
  Tier1: 'Bronze',
  Tier2: 'Silver',
  Tier3: 'Gold',
};

function checkoutConfirmation(result: VerifySessionResponse): string {
  const plan = PLAN_NAMES[result.effectiveTier];
  const until = result.accessUntil
    ? new Date(result.accessUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;
  const isGold = result.effectiveTier === 'Tier3';
  // e.g. "active until 4 January 2027" / Gold: "next monthly fee is due on …"
  const status = !until
    ? 'is active'
    : isGold
      ? `is active — your next monthly fee is due on ${until}`
      : `is active until ${until}`;

  if (result.alreadyProcessed) return `This payment has already been confirmed. Your ${plan} plan ${status}.`;
  if (result.renewed) return `Payment confirmed — your ${plan} plan has been renewed and ${status.replace(/^is /, 'is now ')}.`;
  return `Payment confirmed — welcome to ${plan}. Your plan ${status}.`;
}

// The Profile tab — /account itself. Split from one long page into four
// routes on 2026-12-03 (Profile, /account/documents, /account/messages,
// /account/plan; see AccountShell for the reasoning). Still the landing
// page for every Stripe Payment Link's success redirect, so the two
// checkout-verification effects below stay here.
export default function AccountPage() {
  const router = useRouter();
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
      router.replace('/account/documents');
    }
  }, [router]);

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
      router.replace('/account');
    }
  }, [router]);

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

    router.replace('/account');

    verifyCheckoutSession({ tier, sessionId })
      // Refresh the account first, then show the confirmation, so the
      // message never sits next to the old tier ("Plan · Free") for the
      // second the refresh takes.
      .then(async (result) => {
        await reload();
        setCheckoutMessage({
          text: checkoutConfirmation(result),
          isError: false,
        });
      })
      .catch((err) => {
        setCheckoutMessage({
          text: err instanceof Error ? err.message : 'Could not verify your payment.',
          isError: true,
        });
      });
  }, [router, reload]);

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

    router.replace('/account');

    verifySuccessFeeSession(sessionId)
      .then(() => {
        setCheckoutMessage({ text: 'Success fee payment confirmed — your case is complete.', isError: false });
      })
      .catch((err) => {
        setCheckoutMessage({
          text: err instanceof Error ? err.message : 'Could not verify your payment.',
          isError: true,
        });
      });
  }, [router]);

  return (
    <AccountShell
      active="profile"
      state={state}
      notices={
        <>
          {justUpdated && (
            <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              Profile updated.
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
