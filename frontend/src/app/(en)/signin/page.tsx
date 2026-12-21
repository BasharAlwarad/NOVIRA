'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getCurrentUser, RateLimitedError, requestMagicLink } from '@/lib/api/auth';
import { loadAssessment } from '@/lib/assessment-storage';
import { buildProfileSnapshot } from '@/lib/profile-snapshot';
import type { ProfileSnapshot } from '@/lib/contracts/leads';
import { SiteFooter } from '@/components/site-footer';
import { SignInCodeForm } from '@/components/sign-in-code-form';
import { SiteNav } from '@/components/site-nav';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { SIGNIN_MESSAGES } from '@/lib/i18n/messages/signin';

type PageState =
  | 'checking-session'
  | 'already-signed-in'
  | 'idle'
  | 'submitting'
  | 'sent'
  | 'error'
  | 'rate-limited';

// The standalone sign-in / sign-up entry point. Originally closed a real
// gap (found 2026-08-28): the only other place that could request a magic
// link (SignupPrompt.tsx) only renders on /assessment/result, which itself
// hard-requires a saved assessment in localStorage — a returning user on a
// new device, or one who'd cleared their browser data, had no way back in
// short of redoing the entire 14-question assessment.
//
// Deliberately also serves brand-new users (2026-08-28 decision, see
// CLAUDE.md's "Sign-up UX" entry) — there's no meaningful backend
// distinction between "signup" and "signin" when there's no password, so
// one page and one form correctly handles both: someone who already knows
// about NOVIRA can create an account and start uploading documents
// immediately, without the assessment funnel.
//
// `profile` is read from localStorage on mount (2026-08-28, real bug found
// live: a user who'd completed the assessment — and could already see a
// real opportunity count on /assessment/result — then signed in through
// *this* page instead of that page's embedded SignupPrompt ended up with a
// permanently empty account: this page originally never sent a profile at
// all, on the reasoning that "there may be no local assessment data at all
// on this device." True, but when there IS local data, not sending it
// silently strands it — the account gets created with nothing, /matches
// correctly (but confusingly) shows 0, and there's no error anywhere to
// explain why. Now this page checks localStorage exactly like
// SignupPrompt.tsx does and includes the profile if one exists; if there
// truly is none, it still sends nothing, which was always safe (see
// AuthEndpoints.cs: /auth/verify only overwrites the stored profile when
// one is actually provided, so an existing account's real data is never
// touched by a profile-less sign-in).
//
// keepExistingProfile (2026-12-21, found live): the answers in this
// browser may not belong to the person signing in (a shared family
// computer; the founder signing in as test personas from one browser
// replaced six personas' answers with one leftover assessment). With it
// set, /auth/verify uses them only for an account that has no answers yet;
// an existing account keeps its own.
export default function SignInPage() {
  const lang = useLang();
  const m = SIGNIN_MESSAGES[lang];
  const [state, setState] = useState<PageState>('checking-session');
  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [localProfile, setLocalProfile] = useState<ProfileSnapshot | null>(null);

  useEffect(() => {
    let cancelled = false;

    // One-time sync from localStorage (an external, client-only source) on
    // mount — same pattern as assessment/result/page.tsx's own load.
    const stored = loadAssessment();
    if (stored?.answers) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalProfile(buildProfileSnapshot(stored.answers));
    }

    getCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setHasProfile(user?.hasProfile ?? false);
          setState(user ? 'already-signed-in' : 'idle');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState('idle');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState('submitting');

    try {
      const response = await requestMagicLink(
        localProfile ? { email, profile: localProfile, keepExistingProfile: true } : { email }
      );
      setEmailSent(response.emailSent);
      setState('sent');
    } catch (error) {
      setState(error instanceof RateLimitedError ? 'rate-limited' : 'error');
    }
  };

  return (
    // flex flex-col + flex-1 on the content section (found live 2026-11-09):
    // without this, a short page like this one left a large empty band
    // below SiteFooter — body's own global min-height:100vh filled the
    // rest of the viewport after the footer instead of the footer sitting
    // at the bottom. This pins it there properly (classic sticky footer).
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-md flex-1 px-4 py-20 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
          {m.eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950 sm:text-3xl">
          {m.title}
        </h1>

        {state === 'checking-session' && (
          <p className="mt-6 text-sm text-slate-500">{m.checking}</p>
        )}

        {state === 'already-signed-in' && (
          <div className="mt-6 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5">
            <p className="text-sm font-semibold text-emerald-900">
              {m.alreadySignedIn}
            </p>
            <Link
              href={hasProfile ? localizedHref('/matches', lang) : '/account'}
              className="mt-3 inline-flex h-11 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              {hasProfile ? m.viewMatches : m.goToAccount}
            </Link>
          </div>
        )}

        {state === 'sent' && (
          <div className="mt-6 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5">
            <p className="text-sm font-semibold text-emerald-900">
              {emailSent ? m.checkInbox : m.couldNotSend}
            </p>
            <p className="mt-1 text-sm leading-6 text-emerald-800">
              {emailSent ? m.sentToContinue(email) : m.sendFailed}
            </p>
            {emailSent && <SignInCodeForm email={email} />}
          </div>
        )}

        {(state === 'idle' || state === 'submitting' || state === 'error' || state === 'rate-limited') && (
          <>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {m.intro}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
              <label>
                <span className="sr-only">{m.emailLabel}</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={m.emailPlaceholder}
                  dir="ltr"
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-5 py-3 text-base text-slate-900 shadow-sm shadow-slate-200/50 transition-all duration-200 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
                />
              </label>
              <button
                type="submit"
                disabled={state === 'submitting'}
                className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-400 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {state === 'submitting' ? m.sending : m.sendLink}
              </button>
            </form>

            {state === 'error' && (
              <p className="mt-2 text-sm text-red-600">
                {m.error}
              </p>
            )}

            {state === 'rate-limited' && (
              <p className="mt-2 text-sm text-red-600">
                {m.rateLimited}
              </p>
            )}

            <p className="mt-6 text-sm text-slate-500">
              {m.guidanceBefore}{' '}
              <Link
                href={localizedHref('/assessment', lang)}
                className="font-semibold text-emerald-700 underline underline-offset-2"
              >
                {m.guidanceLink}
              </Link>{' '}
              {m.guidanceAfter}
            </p>
          </>
        )}
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
