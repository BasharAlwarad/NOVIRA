'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { RateLimitedError, verifySignInCode } from '@/lib/api/auth';
import { useLang } from '@/lib/i18n/lang-context';
import { localizedHref } from '@/lib/i18n';
import { SIGNIN_MESSAGES } from '@/lib/i18n/messages/signin';

// "Enter the code instead" on the check-your-inbox screens (added
// 2026-12-06, docs/product/App-Review.md A4). The sign-in email has a link and a
// 6-digit code; when the link opens in a different browser (Instagram,
// Facebook or Gmail's in-app browser), typing the code here signs in this
// browser — the one the person actually started in. Lands where the link
// would: /matches with a profile, /account without.
export function SignInCodeForm({ email }: { email: string }) {
  const router = useRouter();
  const lang = useLang();
  const m = SIGNIN_MESSAGES[lang];
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage(null);
    try {
      const response = await verifySignInCode(email, code);
      router.replace(response.hasProfile ? localizedHref('/matches', lang) : '/account');
    } catch (error) {
      setStatus('error');
      setMessage(
        error instanceof RateLimitedError
          ? m.rateLimited
          : // The backend's own message is English; Arabic pages show their own.
            error instanceof Error && lang === 'en'
            ? error.message
            : m.code.failed
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-emerald-100 pt-4">
      <label htmlFor="sign-in-code" className="block text-sm font-semibold text-emerald-900">
        {m.code.label}
      </label>
      <p className="mt-0.5 text-xs leading-5 text-emerald-800">
        {m.code.help}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id="sign-in-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          required
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="123 456"
          dir="ltr"
          aria-invalid={status === 'error'}
          aria-describedby={message ? 'sign-in-code-message' : undefined}
          className="w-36 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-center font-mono text-lg tracking-[0.2em] text-slate-900 placeholder:text-slate-300 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === 'submitting' ? m.code.checking : m.code.submit}
        </button>
      </div>
      {message && (
        <p id="sign-in-code-message" role="alert" className="mt-2 text-sm text-red-600">
          {message}
        </p>
      )}
    </form>
  );
}
