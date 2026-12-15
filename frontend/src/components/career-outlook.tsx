import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { fieldPage, fieldPagePath } from '@/lib/field-pages';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import {
  BERUFENET_URL,
  CAREER_OUTLOOK_CHECKED,
  NURSING_PAY_SOURCE,
  QUBE_SOURCE_NAME,
  TRAINING_PAY_SOURCE,
  careerOutlookFor,
  outlookSentence,
} from '@/lib/career-outlook';
import { localizedHref, type Lang } from '@/lib/i18n';
import { EnglishNote } from '@/components/english-note';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';
import { CAREER_MESSAGES, CHECKED_AR, GERMAN_NAME_AR, cardText } from '@/lib/i18n/messages/cards';

// G11 career outlook (2026-12-09, docs/research/Career-Outlook-Study.md):
// official facts about an occupation, never a prediction for the user.
// Blocks with no confirmed data are hidden, never estimated.
function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {children}
      <ExternalLink className="ms-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

const euro = (n: number, lang: Lang) =>
  lang === 'ar' ? `${n.toLocaleString('en')} يورو` : `€${n.toLocaleString('en')}`;

export function CareerOutlookCard({
  occupationField,
  listingCount,
  defaultOpen = false,
  className = '',
  lang = 'en',
}: {
  occupationField: string | null | undefined;
  // Approved NOVIRA listings in this field right now; undefined = not loaded.
  listingCount?: number | null;
  defaultOpen?: boolean;
  className?: string;
  lang?: Lang;
}) {
  const outlook = careerOutlookFor(occupationField);
  if (!occupationField || !outlook) return null;

  const m = CAREER_MESSAGES[lang];
  const t = (english: string) => cardText(english, lang);
  const label = occupationFieldName(occupationField, occupationFieldLabel(occupationField), lang);
  const germanTitle = lang === 'ar' ? (GERMAN_NAME_AR[outlook.germanTitle] ?? outlook.germanTitle) : outlook.germanTitle;
  const checked = lang === 'ar' ? (CHECKED_AR[CAREER_OUTLOOK_CHECKED] ?? CAREER_OUTLOOK_CHECKED) : CAREER_OUTLOOK_CHECKED;
  const paySource = outlook.pay?.some((p) => p.area === 'Nursing (all employers)') ? NURSING_PAY_SOURCE : TRAINING_PAY_SOURCE;

  return (
    <details
      open={defaultOpen}
      className={`group rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 ${className}`}
      data-testid="career-outlook"
    >
      <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
        <span className="me-1 inline-block transition group-open:rotate-90" aria-hidden>
          ›
        </span>
        {m.title(label)}
      </summary>

      <div className="mt-3 space-y-4 text-sm leading-6 text-slate-700">
        <p>
          <span className="font-semibold text-slate-900">{germanTitle}</span>
          {outlook.training && <span className="block text-slate-600">{t(outlook.training)}.</span>}
        </p>

        {outlook.pay && (
          <div>
            <p className="font-semibold text-slate-900">{m.payTitle}</p>
            <p className="text-slate-600">{m.payIntro}</p>
            <ul className="mt-1 space-y-1">
              {outlook.pay.map((row) => (
                <li key={row.area}>
                  {outlook.pay!.length > 1 && <span className="text-slate-500">{t(row.area)}: </span>}
                  {row.perYear.map((amount, i) => m.year(i + 1, euro(amount, lang))).join(' · ')}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-slate-500">
              {m.payNote} <SourceLink href={paySource.url}>{t(paySource.name)}</SourceLink>
            </p>
          </div>
        )}

        {outlook.medianSalaryEur !== null && (
          <div>
            <p className="font-semibold text-slate-900">{m.salaryTitle}</p>
            <p>{m.salary(euro(outlook.medianSalaryEur, lang))}</p>
          </div>
        )}

        <div>
          <p className="font-semibold text-slate-900">{m.outlookTitle}</p>
          <p>
            {outlookSentence(outlook.outlook)
              .split(/(?<=\.) /)
              .map(t)
              .join(' ')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {m.groupNote(t(outlook.outlook.name))}{' '}
            <SourceLink href={outlook.outlook.dossierUrl}>{t(QUBE_SOURCE_NAME)}</SourceLink>
          </p>
        </div>

        {typeof listingCount === 'number' && (
          <p data-testid="career-outlook-count">
            <span className="font-semibold text-slate-900">{m.onNovira}</span> {m.listings(listingCount)}
          </p>
        )}

        {outlook.berufenetId !== null && (
          <p>
            {m.whereToWork} <SourceLink href={BERUFENET_URL(outlook.berufenetId)}>{m.berufenet}</SourceLink>
          </p>
        )}

        {fieldPage(occupationField) && (
          <p>
            <Link
              href={localizedHref(fieldPagePath(occupationField), lang)}
              className="font-semibold text-emerald-700 underline underline-offset-2"
            >
              {m.more(lang === 'ar' ? label : label.toLowerCase())}
            </Link>
            <EnglishNote path={fieldPagePath(occupationField)} lang={lang} />
          </p>
        )}

        <p className="text-[11px] leading-4 text-slate-500">
          {m.footer(checked)}
        </p>
      </div>
    </details>
  );
}
