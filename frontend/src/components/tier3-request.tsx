'use client';

import { Crown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchMyTier3Case, requestTier3, signTier3Agreement } from '@/lib/api/tier3';
import {
  getTier3PaymentLink,
  getTier3SuccessFeePaymentLink,
  getTier3MonthlyDisplayEur,
  GOLD_ON_REQUEST_LABEL,
  GOLD_PAYMENTS_ENABLED,
  TIER3_FULL_MONTHLY_EUR,
  TIER3_UNIVERSITY_SUCCESS_FEE_EUR,
} from '@/lib/tier-pricing';
import { TierCard, GOLD_BULLETS } from '@/components/tier-card';
import type { Tier3Case, Tier3CaseStatus } from '@/lib/contracts/tier3';
import type { EffectiveTier } from '@/lib/contracts/account';
import type { Lang } from '@/lib/i18n';
import { TIER3_REQUEST_MESSAGES } from '@/lib/i18n/messages/plan-pages';

const TIER3_STATUS_LABELS: Record<Tier3CaseStatus, string> = {
  Requested: "We've received your request — we'll reach out here to schedule a conversation.",
  ConsultationScheduled: 'Your consultation is scheduled — check your messages for details.',
  AgreementSigned: "Your agreement is signed — we're getting started.",
  ActiveSearch: "We're actively working on your case.",
  ApplicationSubmitted: 'Your application has been submitted.',
  Secured: 'An opportunity has been secured — check your messages for next steps.',
  Complete: 'Your case is complete.',
  // No self-service "request again" action here on purpose — the founder's
  // own call: a refund should route back through a real conversation (the
  // existing Messages channel), not a button, same as the refund itself is
  // never a self-service action anywhere in the app.
  Refunded: "This case was refunded. Message us if you'd like to talk about restarting.",
};

// The "review and sign" sub-state — between the agreement being sent
// (AgreementSentAt set) and signed (SignedAt set). Records the signature
// immediately on submit, independent of payment (see
// backend/Endpoints/Tier3Endpoints.cs's /sign-agreement comment for why
// those are two separate, sequential actions). Copy here follows the same
// novira-legal-check discipline as the rest of this file — the agreement
// text itself (server-rendered, shown verbatim below) is the one place that
// states the real authorization plainly; this surrounding UI copy doesn't
// need to repeat that.
function AgreementSigningForm({
  tier3Case,
  onSigned,
}: {
  tier3Case: Tier3Case;
  onSigned: (updated: Tier3Case) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSign = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await signTier3Agreement(fullName.trim());
      onSigned(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign the agreement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-sm font-semibold text-slate-900">Your full-service agreement is ready</p>
      <p className="mt-1 text-sm text-slate-600">Read it below, then sign to continue to payment.</p>
      <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700">
        {tier3Case.agreementText}
      </pre>
      <label className="mt-3 block text-xs font-semibold text-slate-600">
        Full legal name
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
        />
      </label>
      <label className="mt-3 flex items-start gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5"
        />
        I have read and agree to the terms above.
      </label>
      <button
        type="button"
        onClick={handleSign}
        disabled={submitting || !agreed || fullName.trim().length === 0}
        className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Signing…' : 'Sign agreement'}
      </button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

// Tier 3's own "not self-checkout" entry point (docs/product/Monetization-Strategy.md
// §4.1 item 4) — unlike Tier1/2's instant Stripe Payment Link
// (tier-upgrade-options.tsx), this just registers interest and starts a
// real conversation; the agreement and upfront payment happen later, after
// that conversation, not here (see docs/engineering/architecture/README.md's Tier 3 build-order
// sequencing — this is step 1-2 of it). Self-fetches its own case state
// (same pattern CvGenerationPanel already uses) rather than threading a new
// prop through /account's and /matches' already-large page state.
//
// Deliberately NOT gated on effectiveTier by its callers anymore (found
// 2026-10-17, docs/product/Monetization-Strategy.md §4.2a: the original "only show to
// Tier2 users" gate would hide a user's own case status entirely once their
// effectiveTier actually became Tier3) — this renders unconditionally on
// every page it's placed on, and decides for itself whether to show the
// request CTA or the case status. effectiveTier is only used for the one
// edge case where someone is already Tier3 with no case on record (a state
// that shouldn't arise from the normal flow, but isn't worth showing a
// "want full-service help?" pitch to someone already paying for it).
//
// Copy checked against novira-legal-check: "help you complete and submit
// your application," never "we apply on your behalf" — docs/legal/Legal.md §1's
// wording discipline applies to Tier 3's own copy specifically, even though
// the underlying service does involve submitting under signed authorization
// later on (the discipline is about what's said, not what's eventually
// done).
export function Tier3RequestCard({
  effectiveTier,
  compact = false,
  placement = 'combined',
  lang = 'en',
}: {
  effectiveTier: EffectiveTier;
  // Arabic covers only what a visitor without a case sees (the request box
  // and the "Requested" status); the other case states are signed-in pages.
  lang?: Lang;
  // Same opt-in tight-card style TierUpgradeOptions gained alongside this
  // (see its own comment for the full reasoning) — only applies to this
  // component's idle "want full-service help?" pitch state, the common
  // case most users see. Any state where a real case already exists
  // (signing, payment, status) keeps its existing, more detailed styling
  // and renders at full width (`w-full` beats flex-basis, so it correctly
  // wraps onto its own line within a compact row rather than trying to
  // cram a signing form into a narrow card) — those states are rarer and
  // genuinely need the room.
  compact?: boolean;
  // 'combined' (default, used by /plans/tier-3's dedicated page): shows
  // whichever is relevant on its own — real case status if a case exists,
  // else the idle pitch. 'standalone' (used by /account and /matches,
  // alongside TierUpgradeOptions — see its own comment) only ever renders
  // real case status, nothing when there's no case yet — the idle Gold
  // pitch moved into TierUpgradeOptions itself (found live 2026-11-27: a
  // founder screenshot of a brand-new Free user's /matches showed Gold as
  // the ONLY visible upgrade option, with Bronze/Silver hidden behind the
  // "Upgrade options" accordion below it — the 2026-11-09 fix that pulled
  // this component outside that accordion was only ever meant to stop a
  // user's own *active* case status from getting buried, but it
  // unconditionally pulled the generic idle pitch out too, which belongs
  // with Bronze/Silver, not above them).
  //
  // 'action-only' (added 2026-12-03, when /account split into tabs): the
  // urgent strip above every account tab except Plan. Renders only when
  // the user has something to DO — sign the agreement, pay the first
  // month, pay a requested success fee, or catch up on an overdue month —
  // and nothing otherwise. Plain status ("we'll reach out to schedule a
  // conversation") stays on the Plan tab, via 'standalone'.
  placement?: 'combined' | 'standalone' | 'action-only';
}) {
  const m = TIER3_REQUEST_MESSAGES[lang];
  const [tier3Case, setTier3Case] = useState<Tier3Case | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMyTier3Case()
      .then((result) => {
        setTier3Case(result);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  if (!loaded) {
    return null;
  }

  const fullWidthIfCompact = compact ? 'w-full' : '';

  if (tier3Case && placement === 'action-only') {
    const needsAction =
      (tier3Case.agreementSentAt && !tier3Case.signedAt) ||
      (tier3Case.signedAt && tier3Case.status === 'ConsultationScheduled' && tier3Case.monthlyAmountEur) ||
      (tier3Case.status === 'Secured' && tier3Case.successFeeRequestedAt && !tier3Case.successFeePaidAt) ||
      tier3Case.isPaymentOverdue;
    if (!needsAction) return null;
  }

  if (tier3Case) {
    // Awaiting signature — the agreement's been sent but not yet signed.
    if (tier3Case.agreementSentAt && !tier3Case.signedAt) {
      return (
        <div className={fullWidthIfCompact}>
          <AgreementSigningForm tier3Case={tier3Case} onSigned={setTier3Case} />
        </div>
      );
    }

    // Signed, awaiting payment — status only reaches AgreementSigned once
    // payment is also verified (PurchasesEndpoints.cs), so "signed but
    // status is still ConsultationScheduled" is exactly this sub-state.
    if (tier3Case.signedAt && tier3Case.status === 'ConsultationScheduled' && tier3Case.monthlyAmountEur) {
      const paymentLink = getTier3PaymentLink(tier3Case.monthlyAmountEur);
      return (
        <div className={`rounded-2xl bg-slate-50 p-4 ${fullWidthIfCompact}`}>
          <p className="text-sm font-semibold text-slate-900">Agreement signed — one step left</p>
          <p className="mt-1 text-sm text-slate-600">
            Pay the first month&apos;s fee (€{tier3Case.monthlyAmountEur}) to get started.
          </p>
          {paymentLink ? (
            <a
              href={paymentLink}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-600"
            >
              Pay €{tier3Case.monthlyAmountEur}
            </a>
          ) : (
            <p className="mt-2 text-xs text-red-600">
              Payment isn&apos;t set up yet for this amount — contact us via Messages.
            </p>
          )}
        </div>
      );
    }

    // Secured, success fee requested, not yet paid — no new agreement or
    // signature needed here, the already-signed agreement's own Section 3/4
    // already covers this fee (see Tier3AgreementTemplate.cs).
    if (tier3Case.status === 'Secured' && tier3Case.successFeeRequestedAt && !tier3Case.successFeePaidAt) {
      const successFeeLink = getTier3SuccessFeePaymentLink();
      return (
        <div className={`rounded-2xl bg-slate-50 p-4 ${fullWidthIfCompact}`}>
          <p className="text-sm font-semibold text-slate-900">Congratulations — your opportunity is secured!</p>
          <p className="mt-1 text-sm text-slate-600">
            The final success fee (€{TIER3_UNIVERSITY_SUCCESS_FEE_EUR}) is now due, as agreed in your signed agreement.
          </p>
          {successFeeLink ? (
            <a
              href={successFeeLink}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-600"
            >
              Pay €{TIER3_UNIVERSITY_SUCCESS_FEE_EUR}
            </a>
          ) : (
            <p className="mt-2 text-xs text-red-600">
              Payment isn&apos;t set up yet — contact us via Messages.
            </p>
          )}
        </div>
      );
    }

    return (
      // Yellow tint + Crown icon ties this to the Gold/Tier3 medallion
      // banner above it on /account (CurrentPlanBanner) — was a plain
      // bg-slate-50 box with no visual link to the tier it belongs to,
      // found live to read like an unrelated leftover section.
      <div className={`rounded-2xl border border-yellow-200 bg-yellow-50/60 p-4 ${fullWidthIfCompact}`}>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <Crown className="h-4 w-4 shrink-0 text-yellow-600" aria-hidden="true" />
          {m.statusTitle}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {lang === 'ar' && tier3Case.status === 'Requested' ? m.requested : TIER3_STATUS_LABELS[tier3Case.status]}
        </p>
        {tier3Case.targetOpportunityTitle && (
          <p className="mt-1 text-xs text-slate-500">
            {tier3Case.targetOpportunityTitle}
            {tier3Case.targetOpportunityProvider ? ` — ${tier3Case.targetOpportunityProvider}` : ''}
          </p>
        )}
        {tier3Case.isPaymentOverdue && (
          // docs/product/Monetization-Strategy.md §4.2e's "Gold mid-case handling": the
          // case keeps moving either way — this is a notice, not a block.
          // Renewals always charge the full rate (no carry-up re-discount),
          // so this reuses the same "from Free" Payment Link every renewal
          // does, regardless of which tier the case originally carried up
          // from — see getTier3PaymentLink's own comment.
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
            <p className="text-xs font-semibold text-amber-800">Your monthly payment is overdue</p>
            <p className="mt-1 text-xs text-amber-700">
              We&apos;re continuing your case as normal — just pay when you&apos;re able to.
            </p>
            {getTier3PaymentLink(TIER3_FULL_MONTHLY_EUR) ? (
              <a
                href={getTier3PaymentLink(TIER3_FULL_MONTHLY_EUR)}
                className="mt-2 inline-flex h-8 items-center justify-center rounded-full bg-amber-600 px-4 text-xs font-semibold text-white transition hover:bg-amber-700"
              >
                Pay €{TIER3_FULL_MONTHLY_EUR}
              </a>
            ) : (
              <p className="mt-2 text-xs text-amber-700">Payment isn&apos;t set up yet — contact us via Messages.</p>
            )}
          </div>
        )}
        {!tier3Case.isPaymentOverdue && <Tier3PayEarly periodEndsAt={tier3Case.currentPeriodEndsAt} />}
      </div>
    );
  }

  if (effectiveTier === 'Tier3') {
    return null;
  }

  // The 'standalone' instance only ever shows real case status above —
  // with no case yet, it renders nothing (TierUpgradeOptions shows Gold's
  // idle pitch itself in that case instead — see its own comment).
  if (placement === 'standalone' || placement === 'action-only') {
    return null;
  }

  const handleRequest = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await requestTier3();
      setTier3Case(result);
    } catch (err) {
      if (lang === 'ar') {
        setError(err instanceof Error && err.name === 'NotSignedInError' ? m.signInFirst : m.failed);
      } else {
        setError(err instanceof Error ? err.message : m.failed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (compact) {
    // Gold, matching the Bronze/Silver treatment tier-upgrade-options.tsx
    // gives Tier 1/2 — badge/border/background only, the action button
    // itself stays the same green/size/position as the other two cards
    // ("buttons must be consistent" was explicit feedback). Unlike
    // Tier 1/2, this button still triggers the real request flow (no
    // instant payment — see docs/engineering/architecture/README.md's Tier 3 sections for why),
    // just labeled with a visible starting price so it reads consistently
    // with "Unlock — €X" alongside it. Shares its visual shell with the
    // other compact cards via TierCard (tier-card.tsx).
    return (
      <TierCard
        variant="gold"
        price={
          GOLD_PAYMENTS_ENABLED
            ? `from €${getTier3MonthlyDisplayEur(effectiveTier)}/month`
            : GOLD_ON_REQUEST_LABEL
        }
        bullets={GOLD_BULLETS}
        href="/plans/tier-3"
        fixedWidth
      />
    );
  }

  return (
    <div className="rounded-2xl bg-slate-900 p-4">
      <p className="text-sm font-semibold text-white">{m.title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-300">{m.body}</p>
      <button
        type="button"
        onClick={handleRequest}
        disabled={submitting}
        className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? m.sending : m.request}
      </button>
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
      <p className="mt-3 text-xs text-slate-400">
        {m.note}
      </p>
    </div>
  );
}

// Last 7 days of a paid Gold month: offer paying the next month early
// (2026-12-04). The payment stacks onto the current month's end date
// (PurchasesEndpoints.cs), so paying early never loses a day. Always the
// full monthly rate — the carry-up credit only ever applies to month one.
const PAY_EARLY_WINDOW_DAYS = 7;

function Tier3PayEarly({ periodEndsAt }: { periodEndsAt: string | null }) {
  if (!periodEndsAt) return null;
  const endsAt = new Date(periodEndsAt);
  const now = new Date();
  const daysLeft = Math.ceil((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft > PAY_EARLY_WINDOW_DAYS || daysLeft <= 0) return null;

  const link = getTier3PaymentLink(TIER3_FULL_MONTHLY_EUR);
  const formattedDate = endsAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold text-slate-800">
        Your next monthly fee (€{TIER3_FULL_MONTHLY_EUR}) is due on {formattedDate}
      </p>
      <p className="mt-1 text-xs text-slate-600">
        You can pay it now — the new month starts when the current one ends, so you won&apos;t lose any days.
      </p>
      {link ? (
        <a
          href={link}
          className="mt-2 inline-flex h-8 items-center justify-center rounded-full bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition hover:bg-emerald-600"
        >
          Pay next month — €{TIER3_FULL_MONTHLY_EUR}
        </a>
      ) : (
        <p className="mt-2 text-xs text-slate-600">Payment isn&apos;t set up yet — contact us via Messages.</p>
      )}
    </div>
  );
}
