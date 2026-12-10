'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BellRing, ExternalLink } from 'lucide-react';
import { getCurrentUser } from '@/lib/api/auth';
import { fetchMyAccount } from '@/lib/api/account';
import { fetchFundingReminders, matchFunding, setFundingReminder } from '@/lib/api/funding';
import { loadAssessment } from '@/lib/assessment-storage';
import { buildProfileSnapshot } from '@/lib/profile-snapshot';
import type { FundingFromAbroad, FundingOption, FundingPath } from '@/lib/contracts/funding';
import type { ProfileSnapshot } from '@/lib/contracts/leads';

// G16 (docs/research/Funding-Finder-Study.md). The list is server-rendered
// from the backend catalog; matching and reminders load after mount.

const FROM_ABROAD: Record<FundingFromAbroad, { label: string; className: string }> = {
  Yes: { label: 'Applications from Egypt possible', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  AfterArrival: { label: 'Only once you are enrolled or living in Germany', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  PartnerUniversityOnly: { label: 'Only through an Egyptian partner university', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  Unclear: { label: 'Check on the official page whether you can apply from abroad', className: 'bg-amber-50 text-amber-900 border-amber-200' },
};

const PATH_TITLES: Record<FundingPath, string> = {
  Study: 'For a degree',
  Research: 'For a doctorate or research',
  Ausbildung: 'For an Ausbildung or skilled work',
};

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function FundingCard({
  option,
  reminders,
  onToggleReminder,
  busy,
}: {
  option: FundingOption;
  // null = signed out
  reminders: Set<string> | null;
  onToggleReminder: (id: string, on: boolean) => void;
  busy: boolean;
}) {
  const abroad = FROM_ABROAD[option.fromAbroad];
  const reminded = reminders?.has(option.id) ?? false;
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4" data-testid={`funding-${option.id}`}>
      <h3 className="font-semibold text-slate-950">{option.name}</h3>
      <p className="text-xs text-slate-500">{option.provider}</p>
      <p className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${abroad.className}`}>{abroad.label}</p>
      <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm text-slate-700 sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-slate-900">What you get</dt>
        <dd>{option.amount ?? 'See the official page'}</dd>
        <dt className="font-medium text-slate-900">Who applies</dt>
        <dd>{option.whoApplies}</dd>
        {option.german && (
          <>
            <dt className="font-medium text-slate-900">German</dt>
            <dd>{option.german} asked for</dd>
          </>
        )}
        <dt className="font-medium text-slate-900">Deadline</dt>
        <dd data-testid="funding-deadline">
          {option.nextDeadline ? `Next: ${formatDate(option.nextDeadline)}. ` : ''}
          {option.deadlineNote ?? (option.nextDeadline ? '' : 'Not announced here: see the official page.')}
        </dd>
      </dl>
      {option.condition && <p className="mt-2 text-sm text-slate-700">{option.condition}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <a
          href={option.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline underline-offset-2"
        >
          Official page and criteria
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
        {option.remindable &&
          (reminders ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggleReminder(option.id, !reminded)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-50 ${
                reminded ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              data-testid="funding-remind"
              aria-pressed={reminded}
            >
              {reminded ? <BellRing className="h-3.5 w-3.5" aria-hidden /> : <Bell className="h-3.5 w-3.5" aria-hidden />}
              {reminded ? 'Reminder on' : 'Remind me 2 weeks before'}
            </button>
          ) : (
            <Link href="/signin" className="text-xs text-slate-600 underline underline-offset-2">
              Sign in for a deadline reminder
            </Link>
          ))}
      </div>
    </li>
  );
}

export function FundingFinder({ options }: { options: FundingOption[] }) {
  const [profileFound, setProfileFound] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [fitIds, setFitIds] = useState<string[] | null>(null);
  const [reminders, setReminders] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const stored = loadAssessment();
      let profile: ProfileSnapshot | null = stored ? buildProfileSnapshot(stored.answers) : null;
      try {
        const me = await getCurrentUser();
        if (me) {
          const ids = await fetchFundingReminders();
          if (!cancelled) setReminders(new Set(ids ?? []));
          if (!profile && me.hasProfile) profile = await fetchMyAccount();
        }
        if (profile) {
          const ids = await matchFunding(profile);
          if (!cancelled) {
            setProfileFound(true);
            setFitIds(ids);
          }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Something went wrong.');
      }
      if (!cancelled) setLoaded(true);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleReminder(id: string, on: boolean) {
    setBusy(true);
    setError(null);
    try {
      await setFundingReminder(id, on);
      setReminders((prev) => {
        const next = new Set(prev ?? []);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the reminder.');
    } finally {
      setBusy(false);
    }
  }

  const byId = new Map(options.map((o) => [o.id, o]));
  const fitting = (fitIds ?? []).map((id) => byId.get(id)).filter((o): o is FundingOption => o != null);
  const cardProps = { reminders, onToggleReminder: toggleReminder, busy };

  return (
    <div className="space-y-10">
      {error && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}

      {profileFound && (
        <section aria-labelledby="funding-fit" data-testid="funding-fit">
          <h2 id="funding-fit" className="text-xl font-semibold text-slate-950">
            May fit your profile
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Based on your path, education and work experience from the assessment. You may be able to apply: each
            provider sets its own criteria and decides, so check the official page.
          </p>
          {fitting.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {fitting.map((o) => (
                <FundingCard key={o.id} option={o} {...cardProps} />
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700" data-testid="funding-fit-empty">
              None of the options below matches your path and level right now. The full list is still worth a look.
            </p>
          )}
        </section>
      )}

      {loaded && !profileFound && (
        <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          <Link href="/assessment" className="font-semibold text-emerald-700 underline underline-offset-2">
            Take the free assessment
          </Link>{' '}
          to see which of these may fit your profile.
        </p>
      )}

      {(['Study', 'Research', 'Ausbildung'] as const).map((path) => {
        const list = options.filter((o) => o.path === path);
        if (list.length === 0) return null;
        return (
          <section key={path} aria-labelledby={`funding-${path}`}>
            <h2 id={`funding-${path}`} className="text-xl font-semibold text-slate-950">
              {PATH_TITLES[path]}
            </h2>
            <ul className="mt-4 space-y-3">
              {list.map((o) => (
                <FundingCard key={o.id} option={o} {...cardProps} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
