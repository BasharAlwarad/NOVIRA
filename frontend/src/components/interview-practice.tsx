'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { fetchInterviewPracticeStatus, requestInterviewFeedback } from '@/lib/api/interview-practice';
import { INTERVIEW_QUESTIONS } from '@/lib/interview-guide';
import { localizedHref, type Lang } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { INTERVIEW_PRACTICE_MESSAGES, INTERVIEW_QUESTIONS_AR } from '@/lib/i18n/messages/interview-practice';
import { EnglishNote } from '@/components/english-note';
import {
  MAX_ANSWER_LENGTH,
  type InterviewFeedback,
  type InterviewPracticeStatus,
} from '@/lib/contracts/interview-practice';

type Loaded = { kind: 'signed-out' } | { kind: 'ok'; status: InterviewPracticeStatus } | { kind: 'error' };

// A fixed illustration for the locked view, labelled as an example. The
// German stays German; the feedback lines are in the page's language.
function example(lang: Lang): { question: string; answer: string; feedback: InterviewFeedback } {
  const t = INTERVIEW_PRACTICE_MESSAGES[lang];
  return {
    question: 'Warum haben Sie sich für diesen Beruf entschieden?',
    answer: 'Ich habe Elektronik in der Schule gemocht und ich habe mit mein Onkel Lampen repariert.',
    feedback: {
      onTopic: true,
      strengths: [...t.exampleStrengths],
      toAdd: [...t.exampleToAdd],
      corrections: [{ original: 'mit mein Onkel', corrected: 'mit meinem Onkel', why: t.exampleWhy }],
      improvedAnswer:
        'In der Schule hat mir Elektronik besonders viel Spaß gemacht. Mit meinem Onkel habe ich oft Lampen repariert, und dabei habe ich gemerkt, dass ich gern praktisch arbeite.',
    },
  };
}

// The AI writes its feedback in English (also on the Arabic page, which
// says so), so those lines keep their own direction.
function FeedbackView({ feedback, example = false }: { feedback: InterviewFeedback; example?: boolean }) {
  const t = INTERVIEW_PRACTICE_MESSAGES[useLang()];
  return (
    <div className="space-y-4 text-sm leading-6" data-testid={example ? 'practice-example' : 'practice-feedback'}>
      {!feedback.onTopic && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-amber-900" data-testid="practice-off-topic">
          {t.offTopic}
        </p>
      )}
      {feedback.strengths.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900">{t.whatWorks}</h3>
          <ul className="mt-1 list-disc ps-5 text-slate-700">
            {feedback.strengths.map((s) => (
              <li key={s} dir="auto">
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
      {feedback.toAdd.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900">{t.toAdd}</h3>
          <ul className="mt-1 list-disc ps-5 text-slate-700">
            {feedback.toAdd.map((s) => (
              <li key={s} dir="auto">
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
      {feedback.corrections.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900">{t.language}</h3>
          <ul className="mt-1 space-y-2">
            {feedback.corrections.map((c) => (
              <li key={c.original} className="rounded-xl bg-slate-50 px-3 py-2" dir="ltr">
                <span className="text-red-700 line-through" lang="de">
                  {c.original}
                </span>{' '}
                →{' '}
                <span className="font-semibold text-emerald-800" lang="de">
                  {c.corrected}
                </span>
                <span className="block text-xs text-slate-600" dir="auto">
                  {c.why}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {feedback.improvedAnswer && (
        <div>
          <h3 className="font-semibold text-slate-900">{t.improved}</h3>
          <p className="mt-1 rounded-xl bg-emerald-50 px-4 py-3 text-slate-800" lang="de" dir="ltr" data-testid="practice-improved">
            {feedback.improvedAnswer}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {t.improvedNote}
          </p>
        </div>
      )}
    </div>
  );
}

export function InterviewPractice() {
  const t = INTERVIEW_PRACTICE_MESSAGES[useLang()];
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

  if (!loaded) return <p className="text-sm text-slate-500">{t.loading}</p>;
  if (loaded.kind === 'error') return <p className="text-sm text-red-600">{t.loadError}</p>;
  if (loaded.kind === 'signed-out' || !loaded.status.allowed) return <Locked signedIn={loaded.kind === 'ok'} />;
  return <Practice initialUsed={loaded.status.usedToday} dailyLimit={loaded.status.dailyLimit} />;
}

function Locked({ signedIn }: { signedIn: boolean }) {
  const lang = useLang();
  const t = INTERVIEW_PRACTICE_MESSAGES[lang];
  const EXAMPLE = example(lang);
  return (
    <div className="space-y-6" data-testid="practice-locked">
      <p className="flex gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
        <span>
          {t.lockedText}{' '}
          {signedIn ? (
            <Link href={localizedHref('/plans/tier-2', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
              {t.seeSilver}
            </Link>
          ) : (
            <Link href={localizedHref('/signin', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
              {t.signIn}
            </Link>
          )}
          {t.lockedGuideBefore}{' '}
          <Link href={localizedHref('/interview-guide', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
            {INTERVIEW_PRACTICE_MESSAGES[lang].guideLink}
          </Link>
          <EnglishNote path="/interview-guide" lang={lang} /> {t.lockedGuideAfter}
        </span>
      </p>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{t.example}</p>
        {/* The line keeps the page direction (so it lines up with the page in Arabic); the German is isolated inside. */}
        <p className="mt-2 font-semibold text-slate-900">
          <bdi lang="de">{EXAMPLE.question}</bdi>
        </p>
        <p className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700" lang="de" dir="ltr">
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
  const lang = useLang();
  const t = INTERVIEW_PRACTICE_MESSAGES[lang];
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
      setError(e instanceof Error ? e.message : t.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" data-testid="practice">
      <fieldset className="rounded-2xl border border-slate-200 bg-white p-5">
        <legend className="px-1 text-sm font-semibold text-slate-900">{t.chooseQuestion}</legend>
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
              <span className="flex-1">
                <span className="block font-semibold text-slate-900">
                  <bdi lang="de">{q.german}</bdi>
                </span>
                <span className="text-slate-600">{lang === 'ar' ? INTERVIEW_QUESTIONS_AR[q.id].meaning : q.english}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <label htmlFor="practice-answer" className="block font-semibold text-slate-900">
          <bdi lang="de">{question.german}</bdi>
        </label>
        {question.tip && (
          <p className="mt-1 text-xs text-slate-500">
            {lang === 'ar' ? (INTERVIEW_QUESTIONS_AR[question.id].tip ?? question.tip) : question.tip}
          </p>
        )}
        <p className="mt-3 text-xs leading-5 text-slate-600" data-testid="practice-notice">
          {t.notice}
        </p>
        <textarea
          id="practice-answer"
          lang="de"
          dir="ltr"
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
            {t.left(left, dailyLimit)}
          </span>
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={busy || left === 0 || answer.trim().length < 10}
          className="mt-3 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          data-testid="practice-submit"
        >
          {busy ? t.writing : t.getFeedback}
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600" data-testid="practice-error">
            {error}
          </p>
        )}
      </section>

      {feedback && (
        <section aria-label={t.feedbackLabel} className="rounded-2xl border border-slate-200 bg-white p-5">
          <FeedbackView feedback={feedback} />
          <p className="mt-4 text-xs text-slate-500">
            {t.feedbackNote}
          </p>
        </section>
      )}
    </div>
  );
}
