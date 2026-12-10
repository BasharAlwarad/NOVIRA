import type { Metadata } from 'next';
import Link from 'next/link';
import { InterviewPractice } from '@/components/interview-practice';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';

export const metadata: Metadata = {
  title: 'Interview practice in German',
  robots: { index: false },
};

// G15 (Silver): practise the interview guide's questions and get feedback.
// The guide itself (/interview-guide) is free for everyone.
export default function InterviewPracticePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Silver</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Interview practice in German</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Pick a question companies often ask in an Ausbildung interview, write your answer in German, and get
            feedback on what you said and how you said it. The questions come from the{' '}
            <Link href="/interview-guide" className="font-semibold text-emerald-700 underline underline-offset-2">
              interview guide
            </Link>
            .
          </p>
        </header>
        <InterviewPractice />
      </section>
      <SiteFooter />
    </main>
  );
}
