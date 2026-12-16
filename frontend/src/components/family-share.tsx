'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Users } from 'lucide-react';
import { createFamilyShare, fetchFamilyShareStatus, turnOffFamilyShare } from '@/lib/api/family-share';
import { loadAssessment } from '@/lib/assessment-storage';
import { buildFamilySnapshot, familyLinkUrl, type FamilySharePlan } from '@/lib/family-share';
import type { FamilyShareStatus } from '@/lib/contracts/family-share';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { FAMILY_SHARE_MESSAGES, shareDateLabel } from '@/lib/i18n/messages/my-plan';

// G14 "Share with family". The link carries a copy of the plan as it is when
// the link is made; a new link turns the old one off.
export function FamilyShare({ signedIn, plan }: { signedIn: boolean; plan: FamilySharePlan }) {
  const lang = useLang();
  const t = FAMILY_SHARE_MESSAGES[lang];
  const [status, setStatus] = useState<FamilyShareStatus | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchFamilyShareStatus()
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch(() => {
        // The box still lets them create a link.
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  async function create() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const snapshot = buildFamilySnapshot(plan, loadAssessment()?.answers ?? null);
      const created = await createFamilyShare(snapshot);
      setLink(familyLinkUrl(window.location.origin, created.token, lang));
      setStatus({ active: true, createdAt: new Date().toISOString(), expiresAt: created.expiresAt });
    } catch (e) {
      setError(e instanceof Error ? e.message : t.createFailed);
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setError(null);
    try {
      await turnOffFamilyShare();
      setLink(null);
      setStatus({ active: false, createdAt: null, expiresAt: null });
    } catch (e) {
      setError(e instanceof Error ? e.message : t.turnOffFailed);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // The link stays selectable in the field.
    }
  }

  return (
    <section aria-labelledby="plan-family" className="rounded-2xl border border-slate-200 bg-white p-5" data-testid="family-share">
      <h2 id="plan-family" className="flex items-center gap-2 text-lg font-semibold text-slate-950">
        <Users className="h-5 w-5 text-emerald-700" aria-hidden />
        {t.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-700">{t.intro}</p>

      {!signedIn ? (
        <p className="mt-3 text-sm text-slate-700" data-testid="family-share-signin">
          <Link href={localizedHref('/signin', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
            {t.signIn}
          </Link>{' '}
          {t.signInAfter}
        </p>
      ) : (
        <>
          <ul className="mt-3 list-disc space-y-1 ps-5 text-xs leading-5 text-slate-600" data-testid="family-share-consent">
            {t.consent.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          {status?.active && !link && status.expiresAt && (
            <p className="mt-3 text-sm text-slate-700" data-testid="family-share-active">
              {t.active(shareDateLabel(status.expiresAt, lang))}
            </p>
          )}

          {link && (
            <div className="mt-3" data-testid="family-share-link">
              <p className="text-sm font-medium text-slate-900">{t.linkLabel}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  readOnly
                  value={link}
                  onFocus={(e) => e.currentTarget.select()}
                  dir="ltr"
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  aria-label={t.linkAria}
                  data-testid="family-share-url"
                />
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? t.copied : t.copy}
                </button>
              </div>
              {t.linkLanguageNote && <p className="mt-2 text-xs text-slate-500">{t.linkLanguageNote}</p>}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={create}
              disabled={busy}
              className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              data-testid="family-share-create"
            >
              {status?.active ? t.makeNew : t.make}
            </button>
            {status?.active && (
              <button
                type="button"
                onClick={turnOff}
                disabled={busy}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                data-testid="family-share-off"
              >
                {t.turnOff}
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
