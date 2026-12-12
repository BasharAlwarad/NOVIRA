import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import {
  INTERVIEW_GUIDE_CHECKED,
  INTERVIEW_PHASES,
  INTERVIEW_QUESTIONS,
  NOT_ALLOWED_QUESTIONS,
  SOURCES,
  VIDEO_CHECKLIST,
  type Source,
} from '@/lib/interview-guide';

export const metadata: Metadata = {
  alternates: { canonical: '/interview-guide' },
  title: 'Interview guide for an Ausbildung or university in Germany',
  description:
    'How an Ausbildung interview in Germany works, the questions companies typically ask (in German and English), video interviews from Egypt, university entrance tests, and the questions an employer may not ask.',
};

// D-C (2026-12-09, docs/research/Interview-Guide-Study.md): general, official
// facts only. Free for everyone; G15's practice will use the same questions.
function SourceLink({ source }: { source: Source }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {source.name}
      <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

function Sources({ list }: { list: Source[] }) {
  return (
    <p className="mt-3 text-xs text-slate-500">
      Source:{' '}
      {list.map((s, i) => (
        <span key={s.url}>
          {i > 0 && ' · '}
          <SourceLink source={s} />
        </span>
      ))}
    </p>
  );
}

const card = 'rounded-2xl border border-slate-200 bg-white p-6';

export default function InterviewGuidePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Interview guide</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Preparing for an interview in Germany</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            What an Ausbildung interview usually looks like, the questions companies often ask, how to get ready for a
            video interview from Egypt, what to expect on the way to a university, and which questions an employer may
            not ask. Everything here comes from official German sources, linked under each part.
          </p>
          <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-2 text-sm">
            {[
              ['#ausbildung', 'Ausbildung interview'],
              ['#questions', 'Typical questions'],
              ['#video', 'Video interviews'],
              ['#university', 'University'],
              ['#rights', 'Your rights'],
              ['#money', 'Money'],
            ].map(([href, label]) => (
              <a key={href} href={href} className="rounded-full border border-slate-300 px-3 py-1 text-slate-700 hover:border-emerald-500 hover:text-emerald-800">
                {label}
              </a>
            ))}
          </nav>
        </header>

        <section id="ausbildung" aria-labelledby="h-ausbildung" className={card} data-testid="guide-ausbildung">
          <h2 id="h-ausbildung" className="text-lg font-bold text-slate-900">
            How an Ausbildung interview usually goes
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Every interview is different, so take these steps as a rough guide. The IHK says the interview is not an
            exam: the company wants to see whether you fit together.
          </p>
          <ol className="mt-4 space-y-2 text-sm leading-6 text-slate-700">
            {INTERVIEW_PHASES.map((phase, i) => (
              <li key={phase.title} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800">
                  {i + 1}
                </span>
                <span>
                  <span className="font-semibold text-slate-900">{phase.title}.</span> {phase.text}
                </span>
              </li>
            ))}
          </ol>
          <h3 className="mt-5 text-sm font-semibold text-slate-900">Before the day</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
            <li>Bring your application documents printed out, and something to take notes.</li>
            <li>Be there about 15 minutes before the appointment.</li>
            <li>
              Some companies also use a written aptitude test. It can cover German, maths, technical understanding,
              concentration and general knowledge.
            </li>
          </ul>
          <Sources list={[SOURCES.baInterview, SOURCES.ihkTips, SOURCES.baTests]} />
        </section>

        <section id="questions" aria-labelledby="h-questions" className={card} data-testid="guide-questions">
          <h2 id="h-questions" className="text-lg font-bold text-slate-900">
            Questions companies often ask
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            These are the examples the IHK gives, in German as you may hear them. Practise your answers out loud, in
            German.
          </p>
          <ul className="mt-4 space-y-3">
            {INTERVIEW_QUESTIONS.map((q) => (
              <li key={q.id} className="rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6" data-testid={`guide-q-${q.id}`}>
                <p className="font-semibold text-slate-900" lang="de">
                  {q.german}
                </p>
                <p className="text-slate-600">{q.english}</p>
                {q.tip && <p className="mt-1 text-xs text-slate-500">{q.tip}</p>}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-6 text-slate-700" data-testid="guide-practice-link">
            With Silver you can{' '}
            <Link href="/interview-practice" className="font-semibold text-emerald-700 underline underline-offset-2">
              practise these questions
            </Link>{' '}
            and get feedback on your German answers.
          </p>
          <p className="mt-4 text-sm leading-6 text-slate-700">
            Near the end you will usually be asked whether you have questions. Prepare a few about the training and the
            company.
          </p>
          <Sources list={[SOURCES.ihkTips, SOURCES.baInterview]} />
        </section>

        <section id="video" aria-labelledby="h-video" className={card} data-testid="guide-video">
          <h2 id="h-video" className="text-lg font-bold text-slate-900">
            Video interviews from Egypt
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            More and more companies hold interviews online. Before a video call:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
            {VIDEO_CHECKLIST.map((item) => (
              <li key={item}>{item}</li>
            ))}
            <li>Check the time in the invitation: Egypt and Germany are in different time zones.</li>
          </ul>
          <Sources list={[SOURCES.baInterview]} />
        </section>

        <section id="university" aria-labelledby="h-university" className={card} data-testid="guide-university">
          <h2 id="h-university" className="text-lg font-bold text-slate-900">
            University: usually no interview
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>
              Most programmes choose students by their documents and grades. For programmes with limited places, a
              university can add a letter of motivation, a test or a selection interview, and this differs from
              programme to programme. The programme&apos;s own page says what it asks for.
            </li>
            <li>
              If you need a Studienkolleg (a preparation year, for example with the Thanaweya Amma alone), you usually
              take a written entrance test first: German, and maths for technical courses. At TU Darmstadt, for example,
              it is a 40-minute German test (at least B1) plus about 40 minutes of maths; at Marburg, a 25-minute online
              German test.
            </li>
            <li>
              Some scholarships may also invite applicants to an interview. How it works differs from one to
              another; the scholarship&apos;s own page and the invitation say what to expect.
            </li>
          </ul>
          <Sources list={[SOURCES.daad, SOURCES.stkDarmstadt, SOURCES.stkMarburg]} />
        </section>

        <section id="rights" aria-labelledby="h-rights" className={card} data-testid="guide-rights">
          <h2 id="h-rights" className="text-lg font-bold text-slate-900">
            Questions an employer may not ask
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            German law protects applicants from discrimination because of ethnic origin, gender, religion or belief,
            disability, age or sexual identity. The Federal Anti-Discrimination Agency gives these examples of questions
            that are not allowed in a job interview:
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {NOT_ALLOWED_QUESTIONS.map((q) => (
              <li key={q.german} className="rounded-xl bg-slate-50 px-4 py-2">
                <span className="font-semibold text-slate-900" lang="de">
                  {q.german}
                </span>{' '}
                <span className="text-slate-600">({q.english})</span>
              </li>
            ))}
          </ul>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>
              The agency says you do not have to answer such discriminatory questions truthfully.
            </li>
            <li>
              It also says a headscarf, in the application photo or at the interview, is on its own not a reason to
              reject an application.
            </li>
            <li>
              The law says a claim has to be made in writing within two months; for an application, the two months
              start when you receive the rejection.
            </li>
            <li>
              The agency gives advice in German, English and Arabic. For your own situation, ask them directly.
            </li>
          </ul>
          <Sources list={[SOURCES.adsQuestions, SOURCES.adsHeadscarf, SOURCES.adsAdvice, SOURCES.agg1, SOURCES.agg15]} />
        </section>

        <section id="money" aria-labelledby="h-money" className="rounded-2xl border border-amber-200 bg-amber-50 p-6" data-testid="guide-money">
          <h2 id="h-money" className="text-lg font-bold text-amber-950">
            Money and interviews
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-amber-950">
            <li>
              For finding you an Ausbildung place, a placement agency may only charge the employer, never you. Be
              careful with anyone who asks you to pay for an interview or a contract.
            </li>
            <li>
              If a company invites you to an interview in person, the IHK says your travel costs are in principle
              reimbursed, unless the invitation says otherwise. Ask before you book.
            </li>
          </ul>
          <Sources list={[SOURCES.sgb296a, SOURCES.ihkCosts]} />
          <p className="mt-3 text-sm text-amber-950">
            <Link href="/offer-check" className="font-semibold underline underline-offset-2">
              Is this offer real?
            </Link>{' '}
            ·{' '}
            <Link href="/free-help" className="font-semibold underline underline-offset-2">
              Official free help and scam warning signs
            </Link>
          </p>
        </section>

        <p className="text-xs leading-5 text-slate-500">
          General information from official sources, checked {INTERVIEW_GUIDE_CHECKED}. It is not legal advice and says
          nothing about how an interview will go for you.
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
