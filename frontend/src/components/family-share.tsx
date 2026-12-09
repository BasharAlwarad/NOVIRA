'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Users } from 'lucide-react';
import { createFamilyShare, fetchFamilyShareStatus, turnOffFamilyShare } from '@/lib/api/family-share';
import { loadAssessment } from '@/lib/assessment-storage';
import { buildFamilySnapshot, familyLinkUrl, type FamilySharePlan } from '@/lib/family-share';
import type { FamilyShareStatus } from '@/lib/contracts/family-share';

// G14 "Share with family". The link carries a copy of the plan as it is when
// the link is made; a new link turns the old one off.
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function FamilyShare({ signedIn, plan }: { signedIn: boolean; plan: FamilySharePlan }) {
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
      setLink(familyLinkUrl(window.location.origin, created.token));
      setStatus({ active: true, createdAt: new Date().toISOString(), expiresAt: created.expiresAt });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the link.');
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
      setError(e instanceof Error ? e.message : 'Could not turn off the link.');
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
        Share with your family
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        Make a link your family can open without an account: it shows this plan&apos;s steps, dates and costs, and
        how your profile compares with each path.
      </p>

      {!signedIn ? (
        <p className="mt-3 text-sm text-slate-700" data-testid="family-share-signin">
          <Link href="/signin" className="font-semibold text-emerald-700 underline underline-offset-2">
            Sign in
          </Link>{' '}
          to make a family link.
        </p>
      ) : (
        <>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-600" data-testid="family-share-consent">
            <li>
              The link shows your path, start month, German level, school certificate choice, field, the numbers and
              prices you typed in above, and how your profile compares with each path (if you took the assessment on
              this device).
            </li>
            <li>It never shows your name, email, phone number or documents.</li>
            <li>Anyone who has the link can open it, so only send it to people you trust.</li>
            <li>
              It works for 90 days. You can turn it off at any time, and making a new link turns off the old one.
              Changes you make later are not in the link until you make a new one.
            </li>
          </ul>

          {status?.active && !link && status.expiresAt && (
            <p className="mt-3 text-sm text-slate-700" data-testid="family-share-active">
              You have a family link that works until {dateLabel(status.expiresAt)}. For your privacy we only show a link
              once; make a new one if you need it again.
            </p>
          )}

          {link && (
            <div className="mt-3" data-testid="family-share-link">
              <p className="text-sm font-medium text-slate-900">Your family link (shown only now, so copy it)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  readOnly
                  value={link}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  aria-label="Family link"
                  data-testid="family-share-url"
                />
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={create}
              disabled={busy}
              className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              data-testid="family-share-create"
            >
              {status?.active ? 'Make a new link' : 'Make a family link'}
            </button>
            {status?.active && (
              <button
                type="button"
                onClick={turnOff}
                disabled={busy}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                data-testid="family-share-off"
              >
                Turn off the link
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
