'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { fetchInterviewPracticeStatus, requestInterviewFeedback } from '@/lib/api/interview-practice';
import { INTERVIEW_QUESTIONS } from '@/lib/interview-guide';
import {
  MAX_ANSWER_LENGTH,
  type InterviewFeedback,
  type InterviewPracticeStatus,
} from '@/lib/contracts/interview-practice';

type Loaded = { kind: 'signed-out' } | { kind: 'ok'; status: InterviewPracticeStatus } | { kind: 'error' };

// A fixed illustration for the locked view, labelled as an example.
const EXAMPLE: { question: string; answer: string; feedback: InterviewFeedback } = {
  question: 'Warum haben Sie sich für diesen Beruf entschieden?',
  answer: 'Ich habe Elektronik in der Schule gemocht und ich habe mit mein Onkel Lampen repariert.',
  feedback: {
    onTopic: true,
    strengths: ['You give a real reason and a concrete example.'],
    toAdd: ['Say what you want to learn in the training.'],
    corrections: [{ original: 'mit mein Onkel', corrected: 'mit meinem Onkel', why: '“mit” takes the dative case.' }],
    improvedAnswer:
      'In der Schule hat mir Elektronik besonders viel Spaß gemacht. Mit meinem Onkel habe ich oft Lampen repariert, und dabei habe ich gemerkt, dass ich gern praktisch arbeite.',
  },
};

function FeedbackView({ feedback, example = false }: { feedback: InterviewFeedback; example?: boolean }) {
  return (
    <div className="space-y-4 text-sm leading-6" data-testid={example ? 'practice-example' : 'practice-feedback'}>
      {!feedback.onTopic && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-amber-900" data-testid="practice-off-topic">
          This answer doesn&apos;t quite answer the question yet. See the points below.
        </p>
      )}
      {feedback.strengths.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900">What works</h3>
          <ul className="mt-1 list-disc pl-5 text-slate-700">
            {feedback.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {feedback.toAdd.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900">What an interviewer may still want to hear</h3>
          <ul className="mt-1 list-disc pl-5 text-slate-700">
            {feedback.toAdd.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {feedback.corrections.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900">Language</h3>
          <ul className="mt-1 space-y-2">
            {feedback.corrections.map((c) => (
              <li key={c.original} className="rounded-xl bg-slate-50 px-3 py-2">
                <span className="text-red-700 line-through" lang="de">
                  {c.original}
                </span>{' '}
                →{' '}
                <span className="font-semibold text-emerald-800" lang="de">
                  {c.corrected}
                </span>
                <span className="block text-xs text-slate-600">{c.why}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {feedback.improvedAnswer && (
        <div>
          <h3 className="font-semibold text-slate-900">Your answer, a little smoother</h3>
          <p className="mt-1 rounded-xl bg-emerald-50 px-4 py-3 text-slate-800" lang="de" data-testid="practice-improved">
            {feedback.improvedAnswer}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Built only from what you wrote. Say it in your own words; don&apos;t learn it by heart.
          </p>
        </div>
      )}
    </div>
  );
}

export function InterviewPractice() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchInterviewPracticeStatus()
      .then((status) => {
        if (!cancelled) setLoaded(status ? { kind: 'ok', status } : { kind: 'signed-out' });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ kind: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded) return <p className="text-sm text-slate-500">Loading…</p>;
  if (loaded.kind === 'error')
    return <p className="text-sm text-red-600">Interview practice couldn&apos;t be loaded. Please try again later.</p>;
  if (loaded.kind === 'signed-out' || !loaded.status.allowed) return <Locked signedIn={loaded.kind === 'ok'} />;
  return <Practice initialUsed={loaded.status.usedToday} dailyLimit={loaded.status.dailyLimit} />;
}

function Locked({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="space-y-6" data-testid="practice-locked">
      <p className="flex gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
        <span>
          Interview practice is part of Silver: up to 10 answers a day, with feedback on content and language.{' '}
          {signedIn ? (
            <Link href="/plans/tier-2" className="font-semibold text-emerald-700 underline underline-offset-2">
              See Silver
            </Link>
          ) : (
            <Link href="/signin" className="font-semibold text-emerald-700 underline underline-offset-2">
              Sign in
            </Link>
          )}
          . The{' '}
          <Link href="/interview-guide" className="font-semibold text-emerald-700 underline underline-offset-2">
            interview guide
          </Link>{' '}
          is free for everyone.
        </span>
      </p>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Example</p>
        <p className="mt-2 font-semibold text-slate-900" lang="de">
          {EXAMPLE.question}
        </p>
        <p className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700" lang="de">
          {EXAMPLE.answer}
        </p>
        <div className="mt-4">
          <FeedbackView feedback={EXAMPLE.feedback} example />
        </div>
      </section>
    </div>
  );
}

function Practice({ initialUsed, dailyLimit }: { initialUsed: number; dailyLimit: number }) {
  const [questionId, setQuestionId] = useState(INTERVIEW_QUESTIONS[0].id);
  const [answer, setAnswer] = useState('');
  const [used, setUsed] = useState(initialUsed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const question = INTERVIEW_QUESTIONS.find((q) => q.id === questionId) ?? INTERVIEW_QUESTIONS[0];
  const left = Math.max(0, dailyLimit - used);

  function pick(id: string) {
    setQuestionId(id);
    setAnswer('');
    setFeedback(null);
    setError(null);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const result = await requestInterviewFeedback(questionId, answer);
      setFeedback(result.feedback);
      setUsed(result.usedToday);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The feedback couldn’t be created. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" data-testid="practice">
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-5">
        <legend className="px-1 text-sm font-semibold text-slate-900">Choose a question</legend>
        <div className="mt-2 space-y-2">
          {INTERVIEW_QUESTIONS.map((q) => (
            <label
              key={q.id}
              className={`flex cursor-pointer gap-3 rounded-xl border px-3 py-2 text-sm ${
                q.id === questionId ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200'
              }`}
            >
              <input
                type="radio"
                name="practice-question"
                value={q.id}
                checked={q.id === questionId}
                onChange={() => pick(q.id)}
                className="mt-1"
                data-testid={`practice-pick-${q.id}`}
              />
              <span>
                <span className="block font-semibold text-slate-900" lang="de">
                  {q.german}
                </span>
                <span className="text-slate-600">{q.english}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <label htmlFor="practice-answer" className="block font-semibold text-slate-900" lang="de">
          {question.german}
        </label>
        {question.tip && <p className="mt-1 text-xs text-slate-500">{question.tip}</p>}
        <p className="mt-3 text-xs leading-5 text-slate-600" data-testid="practice-notice">
          Your answer is sent to our AI provider (Anthropic, USA) to write the feedback. NOVIRA doesn&apos;t keep your
          answer or the feedback. Please don&apos;t include your health, religion or other private details.
        </p>
        <textarea
          id="practice-answer"
          lang="de"
          value={answer}
          maxLength={MAX_ANSWER_LENGTH}
          onChange={(e) => setAnswer(e.target.value)}
          rows={7}
          placeholder="Schreiben Sie Ihre Antwort auf Deutsch …"
          className="mt-3 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          data-testid="practice-answer"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {answer.length}/{MAX_ANSWER_LENGTH}
          </span>
          <span data-testid="practice-left">
            {left} of {dailyLimit} answers left for the next 24 hours
          </span>
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={busy || left === 0 || answer.trim().length < 10}
          className="mt-3 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          data-testid="practice-submit"
        >
          {busy ? 'Writing feedback…' : 'Get feedback'}
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600" data-testid="practice-error">
            {error}
          </p>
        )}
      </section>

      {feedback && (
        <section aria-label="Feedback" className="rounded-2xl border border-slate-200 bg-white p-5">
          <FeedbackView feedback={feedback} />
          <p className="mt-4 text-xs text-slate-500">
            Practice feedback on this answer only. It says nothing about whether a company will offer you a place.
          </p>
        </section>
      )}
    </div>
  );
}
