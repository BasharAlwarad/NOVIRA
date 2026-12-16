import Link from 'next/link';
import { InterviewPractice } from '@/components/interview-practice';
import { EnglishNote } from '@/components/english-note';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { localizedHref, type Lang } from '@/lib/i18n';
import { INTERVIEW_PRACTICE_MESSAGES } from '@/lib/i18n/messages/interview-practice';

// G15 (Silver): practise the interview guide's questions and get feedback.
// The guide itself (/interview-guide) is free for everyone. Shared by
// /interview-practice and /ar/interview-practice (§1.7 stage D3).
export function InterviewPracticePage({ lang = 'en' }: { lang?: Lang }) {
  const t = INTERVIEW_PRACTICE_MESSAGES[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">{t.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{t.title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {t.introBefore}{' '}
            <Link
              href={localizedHref('/interview-guide', lang)}
              className="font-semibold text-emerald-700 underline underline-offset-2"
            >
              {t.guideLink}
            </Link>
            <EnglishNote path="/interview-guide" lang={lang} />
            .
          </p>
          {t.feedbackLanguageNote && (
            <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs leading-5 text-amber-800">
              {t.feedbackLanguageNote}
            </p>
          )}
        </header>
        <InterviewPractice />
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
