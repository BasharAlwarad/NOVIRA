'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { updateMyProfile } from '@/lib/api/account';
import { getCurrentUser, RateLimitedError as SignupRateLimitedError, requestMagicLink } from '@/lib/api/auth';
import { RateLimitedError as SaveRateLimitedError, saveResult } from '@/lib/api/leads';
import type {
  EligibilityCheckStatus,
  PathFitEntry,
  ProfileSnapshot,
} from '@/lib/contracts/leads';
import type { RequirementCheck, RequirementStatus } from '@/lib/eligibility-check';
import { SignInCodeForm } from '@/components/sign-in-code-form';

const ELIGIBILITY_STATUS_MAP: Record<RequirementStatus, EligibilityCheckStatus> = {
  met: 'Met',
  addressable: 'Addressable',
  fixed: 'Fixed',
};

type SessionState = 'checking-session' | 'already-signed-in' | 'idle';
type ActionStatus = 'idle' | 'submitting' | 'sent' | 'error' | 'rate-limited';

/**
 * The free account-signup boundary (docs/product/Plan.md §4) — "see the actual
 * opportunities" from OpportunityCounts.tsx becomes a real, working CTA
 * here instead of a static sentence. Email-only magic link, no password
 * (see backend/Endpoints/AuthEndpoints.cs's doc comment for why). If the
 * visitor already has a session (e.g. they signed up on a previous visit),
 * this skips straight to a "View your matches" link instead of asking them
 * to sign up again.
 *
 * Merged with the old standalone `SaveResultPrompt` 2026-11-29 (founder's
 * own call, after noticing two separate "type your email" boxes stacked on
 * one screen read as redundant even though they did genuinely different
 * things underneath — this one creates a real signed-in session via a
 * magic link, the other only ever upserted a `Users` row and sent a one-
 * time static result email, no account, no login). Rather than dropping
 * the save-only option entirely (losing every visitor who finishes the
 * assessment but isn't ready to create an account — a real, if smaller,
 * lead-capture channel), one shared email input now feeds two independent
 * buttons: the signup link stays the primary, filled CTA (what most
 * visitors should do), "Save & email me" is a secondary, outline button
 * for anyone who wants the static result without signing up. The two
 * actions don't gate each other — clicking one doesn't disable or hide the
 * other, since a visitor might reasonably want both (the result emailed
 * now, a sign-in link requested right after).
 *
 * `profile` is sent alongside the email on EITHER action so the `Users`
 * row this creates carries the same Tier 1 profile snapshot regardless of
 * which button was clicked — without it, a visitor who only ever clicks
 * "Save & email me" (or only ever signs up) still needs a profile on file,
 * or /matches' hard filters (for the signup path) or the emailed result
 * itself (for the save path) would have nothing to work from.
 *
 * The already-signed-in branch also syncs `profile` onto the account
 * (2026-08-30) — closing a real gap found live: every other profile-capture
 * path only ever sends a profile at *sign-in time*. A visitor who signs in
 * FIRST (e.g. via /signin, no local assessment yet) and only completes the
 * assessment afterward, while already signed in, used to hit this exact
 * "already signed in, view your matches" branch with no path back — the
 * freshly-computed profile was silently never sent anywhere, and /matches
 * kept showing 0 with no explanation. Best-effort: if the sync call fails,
 * the link to /matches still renders rather than blocking the page on it.
 */
export function SignupPrompt({
  profile,
  verdictHeading,
  verdictBody,
  adviceFactorLabel,
  adviceText,
  pathFit,
  documentChecklist,
  eligibilityChecks,
}: {
  profile: ProfileSnapshot;
  verdictHeading: string;
  verdictBody: string;
  adviceFactorLabel: string | null;
  adviceText: string | null;
  pathFit: PathFitEntry[];
  documentChecklist: string[];
  eligibilityChecks: RequirementCheck[];
}) {
  const [session, setSession] = useState<SessionState>('checking-session');
  const [dismissed, setDismissed] = useState(false);
  const [email, setEmail] = useState('');

  const [signupStatus, setSignupStatus] = useState<ActionStatus>('idle');
  const [signupEmailSent, setSignupEmailSent] = useState(true);

  const [saveStatus, setSaveStatus] = useState<ActionStatus>('idle');
  const [saveEmailSent, setSaveEmailSent] = useState(true);

  useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then(async (user) => {
        if (cancelled) return;

        if (user) {
          await updateMyProfile(profile).catch(() => {});
        }

        if (!cancelled) {
          setSession(user ? 'already-signed-in' : 'idle');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSession('idle');
        }
      });

    return () => {
      cancelled = true;
    };
    // profile is intentionally omitted: it's a freshly-derived object every
    // render (buildProfileSnapshot(answers) in the parent), and this effect
    // is meant to run once on mount only, matching every other one-time-
    // sync effect in this codebase — re-running on every profile identity
    // change would re-trigger the sync/session-check pointlessly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (session === 'checking-session' || dismissed) {
    return null;
  }

  if (session === 'already-signed-in') {
    return (
      <div className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5">
        <p className="text-sm font-semibold text-emerald-900">
          You&apos;re signed in — your matching opportunities are ready.
        </p>
        <Link
          href="/matches"
          className="mt-3 inline-flex h-11 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
        >
          View my matches
        </Link>
      </div>
    );
  }

  // The signup action overrides the whole block once requested — same as
  // the original SignupPrompt — since that's the real conversion event
  // this component exists for. "Save & email me" never does this (see its
  // own handler below): it's a side action that shouldn't hide the primary
  // CTA just because someone also wanted a copy of the static result.
  if (signupStatus === 'sent') {
    return (
      <div className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5">
        <p className="text-sm font-semibold text-emerald-900">
          {signupEmailSent ? 'Check your inbox' : "We couldn't send that email"}
        </p>
        <p className="mt-1 text-sm leading-6 text-emerald-800">
          {signupEmailSent
            ? `We sent a sign-in link to ${email}. Click it to see your matching opportunities — it expires in 15 minutes.`
            : "Something went wrong sending that email — please try again in a moment."}
        </p>
        {signupEmailSent && <SignInCodeForm email={email} />}
      </div>
    );
  }

  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSignupStatus('submitting');

    try {
      const response = await requestMagicLink({ email, profile });
      setSignupEmailSent(response.emailSent);
      setSignupStatus('sent');
    } catch (error) {
      setSignupStatus(error instanceof SignupRateLimitedError ? 'rate-limited' : 'error');
    }
  };

  const handleSave = async () => {
    setSaveStatus('submitting');

    try {
      const response = await saveResult({
        email,
        verdictHeading,
        verdictBody,
        adviceFactorLabel,
        adviceText,
        pathFit,
        documentChecklist,
        continueUrl: `${window.location.origin}/assessment/result`,
        profile,
        eligibilityChecks: eligibilityChecks.map((check) => ({
          label: check.label,
          status: ELIGIBILITY_STATUS_MAP[check.status],
          explanation: check.explanation,
        })),
      });
      setSaveEmailSent(response.emailSent);
      setSaveStatus('sent');
    } catch (error) {
      setSaveStatus(error instanceof SaveRateLimitedError ? 'rate-limited' : 'error');
    }
  };

  const saveButtonLabel =
    saveStatus === 'submitting'
      ? 'Saving…'
      : saveStatus === 'sent'
        ? saveEmailSent
          ? 'Sent ✓'
          : 'Saved (email failed)'
        : 'Save & email me';

  return (
    <div>
      <p className="text-sm font-semibold text-slate-900">
        Ready to see the actual opportunities?
      </p>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Create a free account — no password, just a sign-in link by email —
        to see the real Ausbildung and university opportunities matched to
        your profile. Not ready yet? We can just email you a copy of this
        result instead.
      </p>

      <form onSubmit={handleSignup} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Email address</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-5 py-3 text-base text-slate-900 shadow-sm shadow-slate-200/50 transition-all duration-200 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
          />
        </label>
        {/* Stacked on phones (row 18, 2026-12-10): side by side, the two
            no-wrap buttons ran past the card's edge at 375px. */}
        <div className="flex flex-col gap-2 min-[440px]:flex-row">
          <button
            type="submit"
            disabled={signupStatus === 'submitting'}
            className="inline-flex h-12 shrink-0 items-center min-[440px]:flex-1 min-[440px]:shrink justify-center rounded-full bg-emerald-400 px-6 text-sm font-semibold whitespace-nowrap text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
          >
            {signupStatus === 'submitting' ? 'Sending…' : 'Send me a sign-in link'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saveStatus === 'submitting' || saveStatus === 'sent' || !email}
            className="inline-flex h-12 shrink-0 items-center min-[440px]:flex-1 min-[440px]:shrink justify-center rounded-full border border-emerald-300 px-5 text-sm font-semibold whitespace-nowrap text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
          >
            {saveButtonLabel}
          </button>
        </div>
      </form>

      {signupStatus === 'error' && (
        <p className="mt-2 text-sm text-red-600">
          Something went wrong sending the sign-in link — please try again.
        </p>
      )}
      {signupStatus === 'rate-limited' && (
        <p className="mt-2 text-sm text-red-600">
          Too many attempts — please wait a few minutes and try again.
        </p>
      )}
      {saveStatus === 'error' && (
        <p className="mt-2 text-sm text-red-600">
          Couldn&apos;t save your result — please try again.
        </p>
      )}
      {saveStatus === 'rate-limited' && (
        <p className="mt-2 text-sm text-red-600">
          Too many attempts — please wait a few minutes and try again.
        </p>
      )}

      <p className="mt-3 text-xs text-slate-500">
        Self-reported answers only — not yet verified by us. Either option just needs your email —
        no password, no spam, no sharing with third parties.
      </p>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="mt-2 text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-600 hover:underline"
      >
        No thanks
      </button>
    </div>
  );
}
