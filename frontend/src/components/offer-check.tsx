'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ExternalLink, HelpCircle, MessageCircle } from 'lucide-react';
import { getCurrentUser } from '@/lib/api/auth';
import {
  OFFER_QUESTIONS,
  hintsForText,
  signsShown,
  unsureQuestions,
  type OfferAnswer,
} from '@/lib/offer-check';

const ANSWER_LABELS: { value: OfferAnswer; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unsure', label: 'Not sure' },
];

function SourceLink({ name, url }: { name: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {name}
      <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

// G13: the whole check runs in this component. Nothing typed or pasted here
// leaves the browser or is stored (see src/lib/offer-check.ts).
export function OfferCheck() {
  const [answers, setAnswers] = useState<Record<string, OfferAnswer | undefined>>({});
  const [pasted, setPasted] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [canAskNovira, setCanAskNovira] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((me) => {
        if (!cancelled && me && (me.effectiveTier === 'Tier2' || me.effectiveTier === 'Tier3')) {
          setCanAskNovira(true);
        }
      })
      .catch(() => {
        // Not signed in or the check failed: the page works the same without it.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const hints = hintsForText(pasted);
  const answeredCount = OFFER_QUESTIONS.filter((q) => answers[q.id]).length;
  const signs = signsShown(answers);
  const unsure = unsureQuestions(answers);
  const questionNumber = (id: string) => OFFER_QUESTIONS.findIndex((q) => q.id === id) + 1;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Paste the message (optional)</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Paste the offer or the agency&apos;s message to see which questions below it touches. It stays on your
          device: NOVIRA doesn&apos;t send or save it.
        </p>
        <textarea
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          rows={5}
          dir="auto"
          aria-label="Offer or message text"
          placeholder="Paste the message here (English, Arabic or German)"
          className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-emerald-500 focus:outline-none"
        />
        {pasted.trim() && (
          <div className="mt-3 text-sm leading-6 text-slate-700" data-testid="offer-hints">
            {hints.length === 0 ? (
              <p>None of the words we look for appear in this text. Answer the questions below anyway.</p>
            ) : (
              <ul className="space-y-1">
                {hints.map((hint) => (
                  <li key={hint.questionId}>
                    The text mentions{' '}
                    {hint.words.map((w, i) => (
                      <span key={w}>
                        {i > 0 && ', '}&quot;<bdi className="font-semibold">{w}</bdi>&quot;
                      </span>
                    ))}
                    : look
                    closely at question {questionNumber(hint.questionId)}.
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Questions about the offer</h2>
        <ol className="mt-4 space-y-5">
          {OFFER_QUESTIONS.map((q, index) => (
            <li key={q.id}>
              <fieldset>
                <legend className="text-sm font-medium leading-6 text-slate-800">
                  {index + 1}. {q.question}
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ANSWER_LABELS.map(({ value, label }) => {
                    const selected = answers[q.id] === value;
                    return (
                      <label
                        key={value}
                        className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm ${
                          selected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={value}
                          checked={selected}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: value }))}
                          className="sr-only"
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => setShowResult(true)}
          disabled={answeredCount === 0}
          className="mt-6 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Show the result
        </button>
        {answeredCount > 0 && answeredCount < OFFER_QUESTIONS.length && (
          <p className="mt-2 text-xs text-slate-500">
            You answered {answeredCount} of {OFFER_QUESTIONS.length} questions. The result only covers those.
          </p>
        )}
      </section>

      {showResult && answeredCount > 0 && (
        <section aria-live="polite" className="space-y-4" data-testid="offer-result">
          {signs.length > 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden />
                Warning signs in this offer
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                From your answers, the offer shows these warning signs from official sources. Don&apos;t pay
                anything until you have checked them.
              </p>
              <ul className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
                {signs.map((q) => (
                  <li key={q.id} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
                    <span>
                      {q.sign} <span className="text-slate-500">(</span>
                      <SourceLink name={q.sourceName} url={q.sourceUrl} />
                      <span className="text-slate-500">)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">No warning signs in your answers</h2>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                None of the warning signs you answered apply. That doesn&apos;t prove the offer is real: still check
                the employer through its own website, and never pay anyone for a visa appointment.
              </p>
            </div>
          )}

          {unsure.length > 0 && (
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <HelpCircle className="h-5 w-5 text-sky-600" aria-hidden />
                Find out before you go further
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
                {unsure.map((q) => (
                  <li key={q.id}>{q.question}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 shadow-sm text-sm leading-6 text-slate-700">
            <p>
              For the rules on fees, the official warning signs and official places to ask, see{' '}
              <Link href="/free-help" className="text-emerald-700 underline underline-offset-2">
                Official help and scam warning signs
              </Link>
              .
            </p>
            {canAskNovira && (
              <Link
                href="/account/messages"
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-600 px-4 py-2 font-semibold text-emerald-700 hover:bg-emerald-50"
                data-testid="ask-novira"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                Ask NOVIRA to look at it
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
