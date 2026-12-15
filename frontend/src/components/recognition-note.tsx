import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { RECOGNITION_CHECKED, RECOGNITION_HELP, RECOGNITION_SOURCES, regulatedField } from '@/lib/recognition';
import { localizedHref, type Lang } from '@/lib/i18n';
import { EnglishNote } from '@/components/english-note';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';
import { CHECKED_AR, GERMAN_NAME_AR, PROVIDERS_AR, RECOGNITION_MESSAGES } from '@/lib/i18n/messages/cards';

// G3 recognition step (2026-12-09, docs/research/Recognition-Study.md):
// shown once per page for users whose own field is a regulated health
// profession. General facts, worded conditionally ("if you already have a
// qualification…") — never an assessment of the user's own qualification.
function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-emerald-700 underline-offset-2 underline underline-offset-2"
    >
      {children}
    </a>
  );
}

export function RecognitionNote({
  occupationField,
  defaultOpen = false,
  className = '',
  lang = 'en',
}: {
  occupationField: string | null | undefined;
  defaultOpen?: boolean;
  className?: string;
  lang?: Lang;
}) {
  const regulated = regulatedField(occupationField);
  if (!occupationField || !regulated) return null;

  const m = RECOGNITION_MESSAGES[lang];
  const english = occupationFieldLabel(occupationField);
  const label = lang === 'ar' ? occupationFieldName(occupationField, english, lang) : english.toLowerCase();
  const germanName = lang === 'ar' ? (GERMAN_NAME_AR[regulated.germanName] ?? regulated.germanName) : regulated.germanName;
  const checked = lang === 'ar' ? (CHECKED_AR[RECOGNITION_CHECKED] ?? RECOGNITION_CHECKED) : RECOGNITION_CHECKED;

  return (
    <details open={defaultOpen} className={`group rounded-2xl ${className} border border-slate-200 bg-slate-50 px-4 py-3`}>
      <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
        <span className="me-1 inline-block transition group-open:rotate-90" aria-hidden>
          ›
        </span>
        {m.title}
      </summary>

      <div className="mt-3 space-y-4 text-sm leading-6 text-slate-700">
        <p>{m.intro(label, germanName)}</p>

        <ol className="list-decimal space-y-1 ps-5">
          {m.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <p className="text-xs leading-5 text-slate-600">
          {m.timeCost}{' '}
          <SourceLink href={RECOGNITION_SOURCES.procedure}>{m.portal}</SourceLink>{lang === 'ar' ? '، ' : ', '}
          <SourceLink href={RECOGNITION_SOURCES.residencePermit}>§ 16d AufenthG</SourceLink>.
        </p>

        {regulated.nursing && (
          <p className="text-xs leading-5 text-slate-600">
            {m.nursing}{' '}
            <SourceLink href={RECOGNITION_SOURCES.nursingMeasures}>§ 40 PflBG</SourceLink>{lang === 'ar' ? '، ' : ', '}
            <SourceLink href={RECOGNITION_SOURCES.nursingGerman}>Regierungspräsidium Baden-Württemberg</SourceLink>.
          </p>
        )}

        <div>
          <p className="text-xs font-semibold text-slate-900">{m.freeHelpTitle}</p>
          <ul className="mt-1 space-y-1.5">
            {RECOGNITION_HELP.map((help) => (
              <li key={help.name} className="text-xs leading-5 text-slate-600">
                <a
                  href={help.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 underline-offset-2 underline underline-offset-2"
                >
                  {help.name}
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
                {' — '}
                {lang === 'ar' ? (PROVIDERS_AR[help.name]?.what ?? help.what) : help.what}.
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] leading-4 text-slate-500">
          {m.footer(checked)}{' '}
          <Link href={localizedHref('/free-help', lang)} className="text-emerald-700 underline underline-offset-2">
            {m.freeHelp}
          </Link>
          <EnglishNote path="/free-help" lang={lang} />
        </p>
      </div>
    </details>
  );
}
