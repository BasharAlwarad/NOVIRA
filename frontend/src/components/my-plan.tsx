'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarPlus, ExternalLink, Lock } from 'lucide-react';
import { FamilyShare } from '@/components/family-share';
import { getCurrentUser } from '@/lib/api/auth';
import { fetchMyAccount } from '@/lib/api/account';
import { loadAssessment } from '@/lib/assessment-storage';
import { buildProfileSnapshot } from '@/lib/profile-snapshot';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import type { ProfileSnapshot } from '@/lib/contracts/leads';
import {
  AUSBILDUNG_PAY_THRESHOLD_EUR,
  GERMAN_LESSONS_TO_B1,
  MY_PLAN_CHECKED,
  SCHOOL_BASED_FUNDS_NET_EUR,
  SOURCES,
  STUDENT_FUNDS_PER_MONTH_EUR,
  STUDENT_FUNDS_PER_YEAR_EUR,
  STUDENT_LIVING_COSTS_MAX_EUR,
  STUDENT_LIVING_COSTS_MIN_EUR,
  buildPlan,
  defaultStartMonth,
  enteredCosts,
  fixedCosts,
  isPast,
  monthLabel,
  parseMonth,
  planPathFrom,
  planToIcs,
  totalRange,
  yearOnePay,
  type Month,
  type PlanPath,
  type PlanStep,
  type Source,
} from '@/lib/my-plan';
import { TRAINING_PAY_SOURCE } from '@/lib/career-outlook';

// G12 (docs/research/My-Plan-Study.md). Everything is worked out in the
// browser; the choices below are kept in this browser only.
const STORAGE_KEY = 'novira.myPlan';

type GermanChoice = NonNullable<ProfileSnapshot['germanLevel']> | 'Unknown';

const GERMAN_CHOICES: { value: GermanChoice; label: string }[] = [
  { value: 'Unknown', label: 'Not sure' },
  { value: 'None', label: 'None yet' },
  { value: 'A1', label: 'A1' },
  { value: 'A2', label: 'A2' },
  { value: 'B1', label: 'B1' },
  { value: 'B2', label: 'B2' },
  { value: 'C1', label: 'C1 or higher' },
];

interface Saved {
  path?: PlanPath;
  startMonth?: Month;
  german?: GermanChoice;
  schoolOnly?: boolean;
  lessonsPerWeek?: number | null;
  documents?: number;
  applications?: number;
  entered?: Record<string, number | null>;
}

interface Loaded {
  profile: ProfileSnapshot | null;
  canSeeDetail: boolean;
  signedIn: boolean;
  saved: Saved;
}

const euro = (n: number) => `€${n.toLocaleString('en')}`;

function SourceLink({ source }: { source: Source }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {source.name}
      <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

function readSaved(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : {};
  } catch {
    return {};
  }
}

function germanChoiceFrom(level: ProfileSnapshot['germanLevel']): GermanChoice {
  switch (level) {
    case null:
    case undefined:
      return 'Unknown';
    case 'Beginner':
      return 'A1';
    case 'Intermediate':
      return 'B1';
    case 'Advanced':
    case 'C1Plus':
    case 'Fluent':
      return 'C1';
    default:
      return level;
  }
}

function stepWhen(step: PlanStep): string {
  if (step.startBy) return `Start in ${monthLabel(step.startBy)}`;
  if (step.doneBy) return `As early as you can · done by ${monthLabel(step.doneBy)}`;
  return 'As early as you can';
}

export function MyPlan() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const saved = readSaved();
      const stored = loadAssessment();
      let profile: ProfileSnapshot | null = stored ? buildProfileSnapshot(stored.answers) : null;
      let canSeeDetail = false;
      let signedIn = false;
      try {
        const me = await getCurrentUser();
        if (me) {
          signedIn = true;
          const trialActive = me.trialEndsAt != null && new Date(me.trialEndsAt) > new Date();
          canSeeDetail = me.effectiveTier !== 'Free' || trialActive;
          if (!profile && me.hasProfile) profile = await fetchMyAccount();
        }
      } catch {
        // Signed-out view still works.
      }
      if (!cancelled) setLoaded({ profile, canSeeDetail, signedIn, saved });
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded) {
    return <p className="text-sm text-slate-500">Loading your plan…</p>;
  }
  return <PlanBody key="plan" initial={loaded} />;
}

function PlanBody({ initial }: { initial: Loaded }) {
  const { profile, canSeeDetail, signedIn, saved } = initial;
  const today = useMemo(() => new Date(), []);
  const occupationField = profile?.occupationField ?? null;

  const [path, setPath] = useState<PlanPath>(saved.path ?? planPathFrom(profile?.desiredPath ?? null));
  const [startMonth, setStartMonth] = useState<Month>(
    saved.startMonth ?? defaultStartMonth(path, profile?.startTimeline ?? null, today),
  );
  const [german, setGerman] = useState<GermanChoice>(saved.german ?? germanChoiceFrom(profile?.germanLevel ?? null));
  const [schoolOnly, setSchoolOnly] = useState<boolean>(
    saved.schoolOnly ?? (profile?.highestEducation == null || profile.highestEducation === 'HighSchool'),
  );
  const [lessonsPerWeek, setLessonsPerWeek] = useState<number | null>(saved.lessonsPerWeek ?? null);
  const [documents, setDocuments] = useState<number>(saved.documents ?? 1);
  const [applications, setApplications] = useState<number>(saved.applications ?? 1);
  const [entered, setEntered] = useState<Record<string, number | null>>(saved.entered ?? {});

  useEffect(() => {
    const value: Saved = { path, startMonth, german, schoolOnly, lessonsPerWeek, documents, applications, entered };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Storage full or blocked: the plan still works for this visit.
    }
  }, [path, startMonth, german, schoolOnly, lessonsPerWeek, documents, applications, entered]);

  const validStart = parseMonth(startMonth) ? startMonth : defaultStartMonth(path, null, today);
  const steps = buildPlan({
    path,
    startMonth: validStart,
    germanLevel: german === 'Unknown' ? null : german,
    schoolCertificateOnly: schoolOnly,
    occupationField,
  });
  const fixed = fixedCosts(path, { documents, universityApplications: applications });
  const enteredLines = enteredCosts(path, occupationField);
  const enteredForPath = Object.fromEntries(enteredLines.map((l) => [l.id, entered[l.id] ?? null]));
  const total = totalRange(fixed, enteredForPath);
  const anyPast = steps.some((s) => isPast(s, today));
  const payYearOne = path === 'ausbildung' ? yearOnePay(occupationField) : null;
  const germanFromStart = german === 'None' || german === 'Unknown';

  function changePath(next: PlanPath) {
    setPath(next);
    setStartMonth(defaultStartMonth(next, profile?.startTimeline ?? null, today));
  }

  function downloadCalendar() {
    const blob = new Blob([planToIcs(steps, new Date())], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'novira-my-plan.ics';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      {!profile && (
        <p className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          We couldn&apos;t find your assessment on this device, so the plan starts from the choices below.{' '}
          <Link href="/assessment" className="font-semibold text-emerald-700 underline underline-offset-2">
            Take the assessment
          </Link>{' '}
          to fill them in.
        </p>
      )}

      <section aria-labelledby="plan-about" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="plan-about" className="text-base font-semibold text-slate-950">
          Your plan is based on
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">Path</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['ausbildung', 'university'] as const).map((p) => (
                <label
                  key={p}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${
                    path === p ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-800' : 'border-slate-300 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="plan-path"
                    value={p}
                    checked={path === p}
                    onChange={() => changePath(p)}
                    className="sr-only"
                  />
                  {p === 'ausbildung' ? 'Ausbildung' : 'University'}
                </label>
              ))}
            </div>
            {profile?.desiredPath === 'Employment' && (
              <p className="mt-2 text-xs text-slate-500">A plan for a skilled-work visa isn&apos;t available yet.</p>
            )}
          </fieldset>

          <label className="block text-sm font-medium text-slate-700">
            When you want to start
            <input
              type="month"
              value={startMonth}
              min={`${today.getFullYear()}-01`}
              onChange={(e) => setStartMonth(e.target.value)}
              className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              data-testid="plan-start-month"
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              {path === 'ausbildung'
                ? 'Ausbildung usually starts on 1 August or 1 September.'
                : 'Semesters start in October (winter) and April (summer).'}
            </span>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Your German now
            <select
              value={german}
              onChange={(e) => setGerman(e.target.value as GermanChoice)}
              className="mt-2 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {GERMAN_CHOICES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-start gap-2 self-end text-sm text-slate-700">
            <input
              type="checkbox"
              checked={schoolOnly}
              onChange={(e) => setSchoolOnly(e.target.checked)}
              className="mt-1"
            />
            My highest qualification is the school certificate (Thanaweya Amma)
          </label>
        </div>
        {occupationField && (
          <p className="mt-4 text-xs text-slate-500">Field from your profile: {occupationFieldLabel(occupationField)}</p>
        )}
      </section>

      <section aria-labelledby="plan-steps">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="plan-steps" className="text-lg font-semibold text-slate-950">
            Your steps to a start in {monthLabel(validStart)}
          </h2>
          {canSeeDetail && (
            <button
              type="button"
              onClick={downloadCalendar}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              data-testid="plan-calendar"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden />
              Add to my calendar
            </button>
          )}
        </div>

        {anyPast && (
          <p className="mt-3 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="plan-past">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Some dates below are already behind us. A later start month may leave enough time for every step.
          </p>
        )}

        <ol className="mt-4 space-y-3" data-testid="plan-steps">
          {steps.map((step, i) => (
            <li key={step.id} className="rounded-2xl border border-slate-200 bg-white p-4" data-testid={`plan-step-${step.id}`}>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-950">{step.title}</h3>
                  <p className={`mt-0.5 text-sm font-medium ${isPast(step, today) ? 'text-amber-800' : 'text-emerald-700'}`}>
                    {stepWhen(step)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{step.summary}</p>

                  {step.id === 'german' && germanFromStart && (
                    <label className="mt-3 block text-sm text-slate-700">
                      Lessons a week you plan to take
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={lessonsPerWeek ?? ''}
                        onChange={(e) => setLessonsPerWeek(e.target.value === '' ? null : Number(e.target.value))}
                        className="ml-2 w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                        data-testid="plan-lessons"
                      />
                      {lessonsPerWeek != null && lessonsPerWeek > 0 && (
                        <span className="mt-1 block text-xs text-slate-500" data-testid="plan-lessons-estimate">
                          Your own estimate: {GERMAN_LESSONS_TO_B1} lessons at {lessonsPerWeek} a week is about{' '}
                          {Math.ceil(GERMAN_LESSONS_TO_B1 / lessonsPerWeek)} weeks of lessons, before the exam.
                        </span>
                      )}
                    </label>
                  )}

                  {step.id === 'training-place' && (
                    <p className="mt-2 text-sm text-slate-700" data-testid="plan-interview-link">
                      Invited to an interview?{' '}
                      <Link href="/interview-guide" className="font-semibold text-emerald-700 underline underline-offset-2">
                        how to prepare
                      </Link>
                    </p>
                  )}

                  {canSeeDetail && (
                    <ul
                      className="mt-3 list-disc space-y-1 border-t border-slate-100 pt-3 pl-5 text-sm leading-6 text-slate-700"
                      data-testid="plan-step-detail"
                    >
                      {step.detail.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  )}
                  {/* Official sources stay free for everyone: the embassy warns
                      against anyone charging for visa information. */}
                  <p className="mt-2 text-xs text-slate-500">
                    Official source:{' '}
                    {step.sources.map((s, j) => (
                      <span key={s.url}>
                        {j > 0 && ' · '}
                        <SourceLink source={s} />
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        {!canSeeDetail && (
          <p className="mt-4 flex gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700" data-testid="plan-upgrade">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
            <span>
              Bronze adds a step-by-step checklist for every step and puts the dates in your calendar. The official sources above are free to read.{' '}
              <Link href="/plans" className="font-semibold text-emerald-700 underline underline-offset-2">
                See the plans
              </Link>
            </span>
          </p>
        )}
      </section>

      <section aria-labelledby="plan-costs" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 id="plan-costs" className="text-lg font-semibold text-slate-950">
          What it costs
        </h2>

        <h3 className="mt-4 text-sm font-semibold text-slate-900">Official fees</h3>
        <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-700">
          <label>
            Documents to legalise
            <input
              type="number"
              min={0}
              max={20}
              value={documents}
              onChange={(e) => setDocuments(Math.max(0, Number(e.target.value) || 0))}
              className="ml-2 w-16 rounded-lg border border-slate-300 px-2 py-1"
              data-testid="plan-documents"
            />
          </label>
          {path === 'university' && (
            <label>
              Programmes you apply to
              <input
                type="number"
                min={0}
                max={20}
                value={applications}
                onChange={(e) => setApplications(Math.max(0, Number(e.target.value) || 0))}
                className="ml-2 w-16 rounded-lg border border-slate-300 px-2 py-1"
              />
            </label>
          )}
        </div>
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {fixed.map((c) => (
            <li key={c.id} className="flex justify-between gap-4 py-2">
              <span className="text-slate-700">
                {c.label}{' '}
                <a href={c.source.url} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-700 underline underline-offset-2">
                  source
                </a>
              </span>
              <span className="shrink-0 font-medium text-slate-900">
                {c.min === c.max ? euro(c.min) : `${euro(c.min)}–${euro(c.max)}`}
              </span>
            </li>
          ))}
        </ul>

        <h3 className="mt-6 text-sm font-semibold text-slate-900">Costs with no official price</h3>
        <p className="mt-1 text-xs text-slate-500">Type in the prices you are quoted. Empty fields count as €0.</p>
        <ul className="mt-2 space-y-3 text-sm">
          {enteredLines.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 flex-1 text-slate-700">
                {c.label}
                <span className="block text-xs text-slate-500">
                  {c.hint}
                  {c.source && (
                    <>
                      {' · '}
                      <SourceLink source={c.source} />
                    </>
                  )}
                </span>
              </span>
              <span className="flex items-center gap-1">
                €
                <input
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={entered[c.id] ?? ''}
                  onChange={(e) =>
                    setEntered({ ...entered, [c.id]: e.target.value === '' ? null : Number(e.target.value) })
                  }
                  className="w-24 rounded-lg border border-slate-300 px-2 py-1"
                  aria-label={c.label}
                  data-testid={`plan-cost-${c.id}`}
                />
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-6 flex justify-between gap-4 border-t border-slate-200 pt-4 text-base font-semibold text-slate-950" data-testid="plan-total">
          <span>Your total so far</span>
          <span>{total.min === total.max ? euro(total.min) : `${euro(total.min)}–${euro(total.max)}`}</span>
        </p>

        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" data-testid="plan-funding-link">
          Scholarships and free programmes can lower these costs.{' '}
          <Link href="/funding" className="font-semibold underline underline-offset-2">
            See which may fit your profile
          </Link>
        </p>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700" data-testid="plan-funds">
          <h3 className="font-semibold text-slate-900">Money the embassy asks you to show (not a cost)</h3>
          {path === 'university' ? (
            <p className="mt-1">
              The embassy asks students to have {euro(STUDENT_FUNDS_PER_MONTH_EUR)} a month, so{' '}
              {euro(STUDENT_FUNDS_PER_YEAR_EUR)} for the first year, for example in a blocked account. It is paid out
              to you month by month in Germany. <SourceLink source={SOURCES.studyPage} />
            </p>
          ) : (
            <>
              <p className="mt-1">
                The embassy checks that year-1 training pay is at least {euro(AUSBILDUNG_PAY_THRESHOLD_EUR)} gross a
                month. If a contract pays less, the difference has to be in a blocked account. For school-based
                training, {euro(SCHOOL_BASED_FUNDS_NET_EUR)} net a month has to be available.{' '}
                <SourceLink source={SOURCES.ausbildungLeaflet} />
              </p>
              {payYearOne != null && occupationField && (
                <p className="mt-2" data-testid="plan-pay">
                  For comparison: average year-1 pay under collective agreements for{' '}
                  {occupationFieldLabel(occupationField)} was {euro(payYearOne)} gross a month in 2025. What a
                  company pays can differ, so check the figure in your own contract.{' '}
                  <SourceLink source={TRAINING_PAY_SOURCE} />
                </p>
              )}
              <p className="mt-2">
                The Federal Employment Agency says trainees must be able to pay their living costs for the whole
                training. The training pay counts towards this, but is often not enough.{' '}
                <SourceLink source={SOURCES.baTraining} />
              </p>
            </>
          )}
          {path === 'university' && (
            <p className="mt-2">
              DAAD puts students&apos; living costs at about €{STUDENT_LIVING_COSTS_MIN_EUR}–
              {STUDENT_LIVING_COSTS_MAX_EUR.toLocaleString('en')} a month. <SourceLink source={SOURCES.daadCosts} />
            </p>
          )}
          <p className="mt-2">
            A Deutschlandticket for local and regional transport costs €63 a month in 2026.{' '}
            <SourceLink source={SOURCES.deutschlandticket} />
          </p>
        </div>
      </section>

      <FamilyShare
        signedIn={signedIn}
        plan={{
          path,
          startMonth: validStart,
          germanLevel: german === 'Unknown' ? null : german,
          schoolCertificateOnly: schoolOnly,
          occupationField,
          documents,
          applications,
          entered: enteredForPath,
        }}
      />

      <p className="text-xs leading-5 text-slate-500">
        General information from official sources, checked {MY_PLAN_CHECKED}. It is not advice for your own case and
        says nothing about your chances. Visa rules change: always check the{' '}
        <a
          href="https://kairo.diplo.de/eg-de/service/05-visaeinreise"
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-700 underline underline-offset-2"
        >
          German Embassy Cairo&apos;s pages
        </a>{' '}
        before you apply.
      </p>
    </div>
  );
}
