import Link from 'next/link';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { CareerOutlookCard } from '@/components/career-outlook';
import { PrintButton } from '@/components/print-button';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { FIT_LABELS, PATH_NAMES } from '@/lib/result-display';
import type { EvaluablePath } from '@/lib/assessment-verdict';
import type { ProfileSnapshot } from '@/lib/contracts/leads';
import type { FamilyEvaluablePath, FamilyShareSnapshot } from '@/lib/contracts/family-share';
import {
  AUSBILDUNG_PAY_THRESHOLD_EUR,
  MY_PLAN_CHECKED,
  SCHOOL_BASED_FUNDS_NET_EUR,
  SOURCES,
  STUDENT_FUNDS_PER_MONTH_EUR,
  STUDENT_FUNDS_PER_YEAR_EUR,
  buildPlan,
  enteredCosts,
  fixedCosts,
  isPast,
  monthLabel,
  totalRange,
  type PlanStep,
  type Source,
} from '@/lib/my-plan';

// G14 "Share with family": the read-only view behind a family link. It re-runs
// the same plan and cost code as /my-plan on the shared values, so the facts
// and sources are always today's. Shows no name, email or documents.
const euro = (n: number) => `€${n.toLocaleString('en')}`;
const FIT_ORDER: FamilyEvaluablePath[] = ['university', 'ausbildung', 'employment'];

function SourceLink({ source }: { source: Source }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {source.name}
      <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline print:hidden" aria-hidden />
    </a>
  );
}

function stepWhen(step: PlanStep): string {
  if (step.startBy) return `Start in ${monthLabel(step.startBy)}`;
  if (step.doneBy) return `As early as possible · done by ${monthLabel(step.doneBy)}`;
  return 'As early as possible';
}

export function FamilyPlanView({ snapshot, createdAt }: { snapshot: FamilyShareSnapshot; createdAt: string }) {
  const today = new Date();
  const s = snapshot;
  const steps = buildPlan({
    path: s.path,
    startMonth: s.startMonth,
    germanLevel: s.germanLevel as ProfileSnapshot['germanLevel'],
    schoolCertificateOnly: s.schoolCertificateOnly,
    occupationField: s.occupationField,
  });
  const fixed = fixedCosts(s.path, { documents: s.documents, universityApplications: s.applications });
  const enteredLines = enteredCosts(s.path, s.occupationField).filter((l) => (s.entered?.[l.id] ?? 0) > 0);
  const total = totalRange(fixed, s.entered ?? {});
  const anyPast = steps.some((step) => isPast(step, today));
  const pathName = s.path === 'ausbildung' ? 'an Ausbildung (vocational training)' : 'university studies';
  const fitRows = FIT_ORDER.filter((p) => s.fit?.[p]);
  const sharedOn = new Date(createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-8 print:space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Shared with you</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 print:text-2xl">A plan to Germany</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Someone you know made this plan on NOVIRA and shared it with you on {sharedOn}. It shows the steps, dates and
          costs for {pathName} in Germany, with a start in {monthLabel(s.startMonth)}, worked out from the choices they
          made. Every fact links to its official source.
        </p>
        <div className="mt-4">
          <PrintButton />
        </div>
      </header>

      {fitRows.length > 0 && (
        <section aria-labelledby="family-fit" className="rounded-2xl border border-slate-200 bg-white p-5 print:break-inside-avoid" data-testid="family-fit">
          <h2 id="family-fit" className="text-lg font-semibold text-slate-950">
            How their profile compares with each path
          </h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {fitRows.map((p) => (
              <li key={p} className="flex justify-between gap-4 py-2">
                <span className={`text-slate-700 ${s.highlightedPath === p ? 'font-semibold text-slate-950' : ''}`}>
                  {PATH_NAMES[p as EvaluablePath]}
                </span>
                <span className="font-medium text-slate-900">{FIT_LABELS[s.fit![p]!]}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            From their answers to the NOVIRA assessment, compared with each path&apos;s general requirements. It is not
            a decision by any school, employer or authority, and it says nothing about their chances.
          </p>
        </section>
      )}

      <section aria-labelledby="family-steps">
        <h2 id="family-steps" className="text-lg font-semibold text-slate-950">
          The steps to a start in {monthLabel(s.startMonth)}
        </h2>
        {anyPast && (
          <p className="mt-3 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="family-past">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Some dates below are already behind us. The plan may need a later start month.
          </p>
        )}
        <ol className="mt-4 space-y-3" data-testid="family-steps">
          {steps.map((step, i) => (
            <li key={step.id} className="rounded-2xl border border-slate-200 bg-white p-4 print:break-inside-avoid">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-950">{step.title}</h3>
                  <p className="mt-0.5 text-sm font-medium text-emerald-700">{stepWhen(step)}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{step.summary}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    Official source:{' '}
                    {step.sources.map((src, j) => (
                      <span key={src.url}>
                        {j > 0 && ' · '}
                        <SourceLink source={src} />
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="family-costs" className="rounded-2xl border border-slate-200 bg-white p-5 print:break-inside-avoid">
        <h2 id="family-costs" className="text-lg font-semibold text-slate-950">
          What it costs
        </h2>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">Official fees</h3>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {fixed.map((c) => (
            <li key={c.id} className="flex justify-between gap-4 py-2">
              <span className="text-slate-700">
                {c.label} <span className="text-xs">(<SourceLink source={c.source} />)</span>
              </span>
              <span className="shrink-0 font-medium text-slate-900">
                {c.min === c.max ? euro(c.min) : `${euro(c.min)}–${euro(c.max)}`}
              </span>
            </li>
          ))}
        </ul>
        {enteredLines.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-semibold text-slate-900">Prices they were quoted</h3>
            <ul className="mt-2 divide-y divide-slate-100 text-sm" data-testid="family-entered">
              {enteredLines.map((c) => (
                <li key={c.id} className="flex justify-between gap-4 py-2">
                  <span className="text-slate-700">{c.label}</span>
                  <span className="shrink-0 font-medium text-slate-900">{euro(s.entered![c.id])}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-6 flex justify-between gap-4 border-t border-slate-200 pt-4 text-base font-semibold text-slate-950" data-testid="family-total">
          <span>Total so far</span>
          <span>{total.min === total.max ? euro(total.min) : `${euro(total.min)}–${euro(total.max)}`}</span>
        </p>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
          <h3 className="font-semibold text-slate-900">Money the embassy asks to see (not a cost)</h3>
          {s.path === 'university' ? (
            <p className="mt-1">
              The embassy asks students to have {euro(STUDENT_FUNDS_PER_MONTH_EUR)} a month, so{' '}
              {euro(STUDENT_FUNDS_PER_YEAR_EUR)} for the first year, for example in a blocked account. It is paid out
              month by month in Germany. <SourceLink source={SOURCES.studyPage} />
            </p>
          ) : (
            <p className="mt-1">
              The embassy checks that year-1 training pay is at least {euro(AUSBILDUNG_PAY_THRESHOLD_EUR)} gross a
              month. If a contract pays less, the difference has to be in a blocked account. For school-based training,{' '}
              {euro(SCHOOL_BASED_FUNDS_NET_EUR)} net a month has to be available.{' '}
              <SourceLink source={SOURCES.ausbildungLeaflet} />
            </p>
          )}
        </div>
      </section>

      {s.occupationField && (
        <section aria-label="Career outlook" className="print:break-inside-avoid">
          <p className="mb-2 text-sm text-slate-600">Field they are interested in: {occupationFieldLabel(s.occupationField)}</p>
          <CareerOutlookCard occupationField={s.occupationField} defaultOpen />
        </section>
      )}

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 print:break-inside-avoid" data-testid="family-scam-note">
        <h2 className="font-semibold">Before anyone pays money</h2>
        <p className="mt-1">
          The official fees above are paid to the embassy, uni-assist or the authorities directly. Be careful with anyone
          who asks for money to &ldquo;guarantee&rdquo; a visa, a place or a job.{' '}
          <Link href="/free-help" className="font-semibold underline underline-offset-2">
            Official free help and scam warning signs
          </Link>
        </p>
      </section>

      <p className="text-xs leading-5 text-slate-500">
        General information from official sources, checked {MY_PLAN_CHECKED}. It is not advice for anyone&apos;s own case.
        Visa rules change: always check the{' '}
        <a href="https://kairo.diplo.de/eg-de/service/05-visaeinreise" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
          German Embassy Cairo&apos;s pages
        </a>
        . The person who shared this link can turn it off at any time.
      </p>
    </div>
  );
}
