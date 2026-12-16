import Link from 'next/link';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { CareerOutlookCard } from '@/components/career-outlook';
import { PrintButton } from '@/components/print-button';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { FIT_LABELS, PATH_NAMES } from '@/lib/result-display';
import type { EvaluablePath } from '@/lib/assessment-verdict';
import type { ProfileSnapshot } from '@/lib/contracts/leads';
import type { FamilyEvaluablePath, FamilyShareSnapshot } from '@/lib/contracts/family-share';
import { EnglishNote } from '@/components/english-note';
import { GuideSourceLink } from '@/components/guide-page';
import { localizedHref, type Lang } from '@/lib/i18n';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';
import { CHECKED_AR } from '@/lib/i18n/messages/cards';
import { translateEngineText } from '@/lib/i18n/messages/result';
import {
  FAMILY_VIEW_MESSAGES,
  PLAN_SHARED_MESSAGES,
  STEP_WHEN_MESSAGES,
  euroIn,
  euroRangeIn,
  localizeEnteredCosts,
  localizeFixedCosts,
  localizePlan,
  shareDateLabel,
} from '@/lib/i18n/messages/my-plan';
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
const FIT_ORDER: FamilyEvaluablePath[] = ['university', 'ausbildung', 'employment'];

function SourceLink({ source, lang }: { source: Source; lang: Lang }) {
  if (lang === 'ar') return <GuideSourceLink source={source} />;
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {source.name}
      <ExternalLink className="ms-0.5 inline h-3 w-3 align-baseline print:hidden" aria-hidden />
    </a>
  );
}

function stepWhen(step: PlanStep, lang: Lang): string {
  const t = STEP_WHEN_MESSAGES[lang];
  if (step.startBy) return t.start(monthLabel(step.startBy, lang));
  if (step.doneBy) return t.family.doneBy(monthLabel(step.doneBy, lang));
  return t.family.early;
}

export function FamilyPlanView({
  snapshot,
  createdAt,
  lang = 'en',
}: {
  snapshot: FamilyShareSnapshot;
  createdAt: string;
  lang?: Lang;
}) {
  const t = FAMILY_VIEW_MESSAGES[lang];
  const shared = PLAN_SHARED_MESSAGES[lang];
  const euro = (n: number) => euroIn(n, lang);
  const month = (m: string) => monthLabel(m, lang);
  const today = new Date();
  const s = snapshot;
  const planInput = {
    path: s.path,
    startMonth: s.startMonth,
    germanLevel: s.germanLevel as ProfileSnapshot['germanLevel'],
    schoolCertificateOnly: s.schoolCertificateOnly,
    occupationField: s.occupationField,
  };
  const steps = localizePlan(buildPlan(planInput), planInput, lang);
  const counts = { documents: s.documents, universityApplications: s.applications };
  const fixed = localizeFixedCosts(fixedCosts(s.path, counts), counts, lang);
  const enteredLines = localizeEnteredCosts(enteredCosts(s.path, s.occupationField), lang).filter(
    (l) => (s.entered?.[l.id] ?? 0) > 0,
  );
  const total = totalRange(fixed, s.entered ?? {});
  const anyPast = steps.some((step) => isPast(step, today));
  const pathName = s.path === 'ausbildung' ? t.pathAusbildung : t.pathUniversity;
  const fitRows = FIT_ORDER.filter((p) => s.fit?.[p]);
  const sharedOn = shareDateLabel(createdAt, lang);
  const checked = lang === 'ar' ? (CHECKED_AR[MY_PLAN_CHECKED] ?? MY_PLAN_CHECKED) : MY_PLAN_CHECKED;

  return (
    <div className="space-y-8 print:space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">{t.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 print:text-2xl">{t.title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{t.intro(sharedOn, pathName, month(s.startMonth))}</p>
        <div className="mt-4">
          <PrintButton label={t.print} />
        </div>
      </header>

      {fitRows.length > 0 && (
        <section aria-labelledby="family-fit" className="rounded-2xl border border-slate-200 bg-white p-5 print:break-inside-avoid" data-testid="family-fit">
          <h2 id="family-fit" className="text-lg font-semibold text-slate-950">
            {t.fitTitle}
          </h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {fitRows.map((p) => (
              <li key={p} className="flex justify-between gap-4 py-2">
                <span className={`text-slate-700 ${s.highlightedPath === p ? 'font-semibold text-slate-950' : ''}`}>
                  {translateEngineText(PATH_NAMES[p as EvaluablePath], lang)}
                </span>
                <span className="font-medium text-slate-900">{translateEngineText(FIT_LABELS[s.fit![p]!], lang)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            {t.fitNote}
          </p>
        </section>
      )}

      <section aria-labelledby="family-steps">
        <h2 id="family-steps" className="text-lg font-semibold text-slate-950">
          {t.stepsTitle(month(s.startMonth))}
        </h2>
        {anyPast && (
          <p className="mt-3 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="family-past">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {t.past}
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
                  <p className="mt-0.5 text-sm font-medium text-emerald-700">{stepWhen(step, lang)}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{step.summary}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {shared.officialSource}{' '}
                    {step.sources.map((src, j) => (
                      <span key={src.url}>
                        {j > 0 && ' · '}
                        <SourceLink source={src} lang={lang} />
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
          {shared.costsTitle}
        </h2>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">{shared.officialFees}</h3>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {fixed.map((c) => (
            <li key={c.id} className="flex justify-between gap-4 py-2">
              <span className="text-slate-700">
                {c.label}{' '}
                {lang === 'ar' ? (
                  // A long source name wraps as one box in Arabic; brackets around it would be left on their own.
                  <span className="block text-xs">
                    <SourceLink source={c.source} lang={lang} />
                  </span>
                ) : (
                  <span className="text-xs">
                    (<SourceLink source={c.source} lang={lang} />)
                  </span>
                )}
              </span>
              <span className="shrink-0 font-medium text-slate-900">{euroRangeIn(c.min, c.max, lang)}</span>
            </li>
          ))}
        </ul>
        {enteredLines.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-semibold text-slate-900">{t.quoted}</h3>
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
          <span>{t.total}</span>
          <span>{euroRangeIn(total.min, total.max, lang)}</span>
        </p>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
          <h3 className="font-semibold text-slate-900">{t.fundsTitle}</h3>
          {s.path === 'university' ? (
            <p className="mt-1">
              {shared.fundsUniversityStart(euro(STUDENT_FUNDS_PER_MONTH_EUR), euro(STUDENT_FUNDS_PER_YEAR_EUR))}{' '}
              {t.fundsUniversityEnd} <SourceLink source={SOURCES.studyPage} lang={lang} />
            </p>
          ) : (
            <p className="mt-1">
              {shared.fundsAusbildung(euro(AUSBILDUNG_PAY_THRESHOLD_EUR), euro(SCHOOL_BASED_FUNDS_NET_EUR))}{' '}
              <SourceLink source={SOURCES.ausbildungLeaflet} lang={lang} />
            </p>
          )}
        </div>
      </section>

      {s.occupationField && (
        <section aria-label={t.careerAria} className="print:break-inside-avoid">
          <p className="mb-2 text-sm text-slate-600">
            {t.field(occupationFieldName(s.occupationField, occupationFieldLabel(s.occupationField), lang))}
          </p>
          <CareerOutlookCard occupationField={s.occupationField} defaultOpen lang={lang} />
        </section>
      )}

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 print:break-inside-avoid" data-testid="family-scam-note">
        <h2 className="font-semibold">{t.scamTitle}</h2>
        <p className="mt-1">
          {t.scamBody}{' '}
          <Link href={localizedHref('/free-help', lang)} className="font-semibold underline underline-offset-2">
            {t.scamLink}
          </Link>
          <EnglishNote path="/free-help" lang={lang} />
        </p>
      </section>

      <p className="text-xs leading-5 text-slate-500">
        {t.disclaimerBefore(checked)}{' '}
        <a href="https://kairo.diplo.de/eg-de/service/05-visaeinreise" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
          {shared.embassyPages}
        </a>
        {t.disclaimerAfter}
      </p>
    </div>
  );
}
