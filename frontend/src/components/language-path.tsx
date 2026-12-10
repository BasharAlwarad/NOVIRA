import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import {
  ENGLISH_TESTS,
  GERMAN_COURSES,
  GERMAN_EXAMS,
  GERMAN_TIME_NOTE,
  GERMAN_TIME_SOURCE,
  LANGUAGE_PATH_CHECKED,
  levelLabel,
  type LanguageGap,
  type Provider,
} from '@/lib/language-path';

// G2 language path (2026-12-09, docs/research/Language-Path-Study.md): the
// level asked vs the user's, one general time figure, and where to learn and
// take exams in Egypt. Facts about the listing or path only — never a
// personal estimate of when the user will be ready.
type LanguagePathContext = 'listing' | 'ausbildung' | 'university';

function askedLine(context: LanguagePathContext, gap: LanguageGap): string {
  const required = levelLabel(gap.required);
  if (context === 'ausbildung') return 'An Ausbildung visa asks for a German B1 certificate.';
  return `This listing asks for ${gap.language} ${required}.`;
}

function yoursLine(gap: LanguageGap): string {
  const yours = levelLabel(gap.yours);
  return yours ? `Your ${gap.language} level: ${yours}.` : `You haven't given a ${gap.language} level yet.`;
}

function ProviderList({ title, providers }: { title: string; providers: Provider[] }) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-900">{title}</p>
      <ul className="mt-1 space-y-1.5">
        {providers.map((provider) => (
          <li key={provider.name + provider.where} className="text-xs leading-5 text-slate-600">
            {provider.url ? (
              <a
                href={provider.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-emerald-700 underline-offset-2 underline underline-offset-2"
              >
                {provider.name}
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            ) : (
              <span className="font-medium text-slate-800">{provider.name}</span>
            )}
            {' — '}
            {provider.where}. {provider.what}.
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LanguagePath({
  gaps,
  context,
  defaultOpen = false,
}: {
  gaps: LanguageGap[];
  context: LanguagePathContext;
  defaultOpen?: boolean;
}) {
  if (gaps.length === 0) return null;

  const german = gaps.find((gap) => gap.language === 'German');
  const english = gaps.find((gap) => gap.language === 'English');

  return (
    <details open={defaultOpen} className="group rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
        <span className="mr-1 inline-block transition group-open:rotate-90" aria-hidden>
          ›
        </span>
        Language path
      </summary>

      <div className="mt-3 space-y-4">
        {context === 'university' ? (
          <div className="space-y-1 text-sm leading-6 text-slate-700">
            <p>
              German-taught programmes usually ask for German B1. English-taught ones ask for strong English
              instead, which each university sets as an IELTS or TOEFL score.
            </p>
            {german && <p>{yoursLine(german)}</p>}
            {english && <p>{yoursLine(english)}</p>}
          </div>
        ) : (
          <div className="space-y-1 text-sm leading-6 text-slate-700">
            {gaps.map((gap) => (
              <p key={gap.language}>
                {askedLine(context, gap)} {yoursLine(gap)}
              </p>
            ))}
          </div>
        )}

        {german && (
          <>
            <p className="text-xs leading-5 text-slate-600">
              {GERMAN_TIME_NOTE}{' '}
              <a
                href={GERMAN_TIME_SOURCE}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 underline-offset-2 underline underline-offset-2"
              >
                Source
              </a>
            </p>
            <ProviderList title="Where to learn German in Egypt" providers={GERMAN_COURSES} />
            <ProviderList title="Recognised German exams in Egypt" providers={GERMAN_EXAMS} />
          </>
        )}
        {english && <ProviderList title="English tests in Egypt" providers={ENGLISH_TESTS} />}

        <p className="text-[11px] leading-4 text-slate-500">
          General information, checked {LANGUAGE_PATH_CHECKED}. Courses, dates and fees change, so check with the
          provider. NOVIRA isn&apos;t connected to any of them.{' '}
          <Link href="/free-help" className="text-emerald-700 underline underline-offset-2">
            Official help and scam warning signs
          </Link>
        </p>
      </div>
    </details>
  );
}
