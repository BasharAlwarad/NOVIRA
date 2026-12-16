'use client';

import Link from 'next/link';
import { useState } from 'react';
import { requestAccountDeletion } from '@/lib/api/account';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { DELETE_ACCOUNT_MESSAGES, DELETION_REASON_VALUES } from '@/lib/i18n/messages/account';

// Step 1 of the account-deletion cooling-off flow (docs/engineering/architecture/README.md's
// "UI/UX hardening pass" has the full 8-step design). Deliberately its own
// page, not a modal — no modal component exists anywhere in this codebase,
// and this is weighty enough to deserve one. Nothing here is destructive —
// this only ever sends an email; the real scheduling happens at
// /account/confirm-delete, after the user re-proves they own the inbox.
// Reasons: DELETION_REASON_VALUES (the English values the backend counts)
// with their labels in DELETE_ACCOUNT_MESSAGES.reasons.
export default function DeleteAccountPage() {
  const lang = useLang();
  const t = DELETE_ACCOUNT_MESSAGES[lang];
  const accountHref = localizedHref('/account', lang);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [otherReason, setOtherReason] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    setSending(true);
    setError(null);
    try {
      const reason =
        selectedReason === 'Other'
          ? otherReason.trim() || null
          : selectedReason;
      await requestAccountDeletion(reason);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.failed);
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-lg flex-1 px-4 py-16 sm:px-6">
        <Link href={accountHref} className="text-xs font-medium text-slate-500 hover:text-slate-600">
          {t.back}
        </Link>

        {sent ? (
          <div className="mt-6 rounded-4xl border border-slate-200 bg-white p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
            <h1 className="text-xl font-semibold text-slate-950">{t.sentTitle}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {t.sentBody}
            </p>
            {t.emailNote && <p className="mt-2 text-xs text-slate-500">{t.emailNote}</p>}
          </div>
        ) : (
          <div className="mt-6 rounded-4xl border border-red-200 bg-white p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
            <h1 className="text-xl font-semibold text-slate-950">{t.title}</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {t.bodyBefore} <strong>{t.coolingOff}</strong>
              {lang === 'ar' ? '' : ' '}
              {t.bodyAfter}
            </p>

            <div className="mt-6">
              <p className="text-sm font-semibold text-slate-900">
                {t.whyTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500">{t.whyOptional}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {DELETION_REASON_VALUES.map((option, index) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedReason(selectedReason === option ? null : option)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      selectedReason === option
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.reasons[index]}
                  </button>
                ))}
              </div>
              {selectedReason === 'Other' && (
                <textarea
                  value={otherReason}
                  onChange={(e) => setOtherReason(e.target.value)}
                  placeholder={t.tellMore}
                  rows={2}
                  className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-100"
                />
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSend}
                disabled={sending}
                className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? t.sending : t.send}
              </button>
              <Link href={accountHref} className="text-sm font-semibold text-slate-600 hover:text-slate-800">
                {t.neverMind}
              </Link>
            </div>
            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
          </div>
        )}
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
