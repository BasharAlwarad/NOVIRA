'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { verifyMagicLink } from '@/lib/api/auth';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { AUTH_VERIFY_MESSAGES } from '@/lib/i18n/messages/account';

type VerifyState = 'verifying' | 'success' | 'error';

// useSearchParams() requires a Suspense boundary (Next.js opts the page out
// of static prerendering otherwise — this build broke on that exact error
// until this was added) — the actual token-reading logic lives in the inner
// component below, this just wraps it.
export default function AuthVerifyPage() {
  const lang = useLang();
  const t = AUTH_VERIFY_MESSAGES[lang];
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
          <SiteNav lang={lang} />
          <section className="mx-auto w-full max-w-lg flex-1 px-4 py-24 text-center sm:px-6">
            <p className="text-sm text-slate-600">{t.signingIn}</p>
          </section>
          <SiteFooter lang={lang} />
        </main>
      }
    >
      <AuthVerifyContent />
    </Suspense>
  );
}

function AuthVerifyContent() {
  const router = useRouter();
  const lang = useLang();
  const t = AUTH_VERIFY_MESSAGES[lang];
  const searchParams = useSearchParams();
  const [state, setState] = useState<VerifyState>('verifying');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState('error');
      return;
    }

    verifyMagicLink({ token })
      .then((response) => {
        // A profile-less account (signed up via the standalone /signin
        // page, never completed the assessment) has nothing for /matches
        // to show — land them on /account instead, where they can start
        // uploading documents immediately. An account with a real profile
        // still goes straight to /matches, unchanged.
        router.replace(localizedHref(response.hasProfile ? '/matches' : '/account', lang));
      })
      .catch(() => {
        setState('error');
      });
    // Only ever runs once per page load against the token in the URL — a
    // fresh token would mean a fresh page load anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-lg flex-1 px-4 py-24 text-center sm:px-6">
        {state === 'verifying' && <p className="text-sm text-slate-600">{t.signingIn}</p>}

        {state === 'error' && (
          <div className="rounded-4xl border border-slate-200 bg-white p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
            <h1 className="text-xl font-semibold text-slate-950">{t.invalidTitle}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">{t.invalidBody}</p>
            <Link
              href={localizedHref('/signin', lang)}
              className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-emerald-400 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              {t.signInAgain}
            </Link>
          </div>
        )}
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
