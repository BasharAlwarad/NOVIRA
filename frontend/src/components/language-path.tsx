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
import { localizedHref, type Lang } from '@/lib/i18n';
import { EnglishNote } from '@/components/english-note';
import {
  CHECKED_AR,
  GERMAN_TIME_NOTE_AR,
  LANGUAGE_PATH_MESSAGES,
  LEVEL_WORDS_AR,
  PROVIDERS_AR,
} from '@/lib/i18n/messages/cards';

// G2 language path (2026-12-09, docs/research/Language-Path-Study.md): the
// level asked vs the user's, one general time figure, and where to learn and
// take exams in Egypt. Facts about the listing or path only — never a
// personal estimate of when the user will be ready.
type LanguagePathContext = 'listing' | 'ausbildung' | 'university';

function levelIn(level: string | null, lang: Lang): string | null {
  const label = levelLabel(level);
  return label && lang === 'ar' ? (LEVEL_WORDS_AR[label] ?? label) : label;
}

function languageName(gap: LanguageGap, lang: Lang): string {
  const m = LANGUAGE_PATH_MESSAGES[lang];
  return gap.language === 'German' ? m.german : m.english;
}

function askedLine(context: LanguagePathContext, gap: LanguageGap, lang: Lang): string {
  const m = LANGUAGE_PATH_MESSAGES[lang];
  if (context === 'ausbildung') return m.ausbildungAsks;
  // English keeps the capitalised name ("German B1"), as before.
  return m.listingAsks(lang === 'en' ? gap.language : languageName(gap, lang), levelIn(gap.required, lang) ?? '');
}

function yoursLine(gap: LanguageGap, lang: Lang): string {
  const m = LANGUAGE_PATH_MESSAGES[lang];
  const name = lang === 'en' ? gap.language : languageName(gap, lang);
  const yours = levelIn(gap.yours, lang);
  return yours ? m.yours(name, yours) : m.noLevel(name);
}

function ProviderList({ title, providers, lang }: { title: string; providers: Provider[]; lang: Lang }) {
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
            {lang === 'ar' ? PROVIDERS_AR[provider.name]?.where ?? provider.where : provider.where}
            {lang === 'ar' ? '، ' : '. '}
            {lang === 'ar' ? PROVIDERS_AR[provider.name]?.what ?? provider.what : provider.what}.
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
  lang = 'en',
}: {
  gaps: LanguageGap[];
  context: LanguagePathContext;
  defaultOpen?: boolean;
  lang?: Lang;
}) {
  if (gaps.length === 0) return null;
  const m = LANGUAGE_PATH_MESSAGES[lang];

  const german = gaps.find((gap) => gap.language === 'German');
  const english = gaps.find((gap) => gap.language === 'English');

  return (
    <details open={defaultOpen} className="group rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
        <span className="me-1 inline-block transition group-open:rotate-90" aria-hidden>
          ›
        </span>
        {m.title}
      </summary>

      <div className="mt-3 space-y-4">
        {context === 'university' ? (
          <div className="space-y-1 text-sm leading-6 text-slate-700">
            <p>{m.university}</p>
            {german && <p>{yoursLine(german, lang)}</p>}
            {english && <p>{yoursLine(english, lang)}</p>}
          </div>
        ) : (
          <div className="space-y-1 text-sm leading-6 text-slate-700">
            {gaps.map((gap) => (
              <p key={gap.language}>
                {askedLine(context, gap, lang)} {yoursLine(gap, lang)}
              </p>
            ))}
          </div>
        )}

        {german && (
          <>
            <p className="text-xs leading-5 text-slate-600">
              {lang === 'ar' ? GERMAN_TIME_NOTE_AR : GERMAN_TIME_NOTE}{' '}
              <a
                href={GERMAN_TIME_SOURCE}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 underline-offset-2 underline underline-offset-2"
              >
                {m.source}
              </a>
            </p>
            <ProviderList title={m.learnGerman} providers={GERMAN_COURSES} lang={lang} />
            <ProviderList title={m.germanExams} providers={GERMAN_EXAMS} lang={lang} />
          </>
        )}
        {english && <ProviderList title={m.englishTests} providers={ENGLISH_TESTS} lang={lang} />}

        <p className="text-[11px] leading-4 text-slate-500">
          {m.footer(lang === 'ar' ? (CHECKED_AR[LANGUAGE_PATH_CHECKED] ?? LANGUAGE_PATH_CHECKED) : LANGUAGE_PATH_CHECKED)}{' '}
          <Link href={localizedHref('/free-help', lang)} className="text-emerald-700 underline underline-offset-2">
            {m.freeHelp}
          </Link>
          <EnglishNote path="/free-help" lang={lang} />
        </p>
      </div>
    </details>
  );
}
