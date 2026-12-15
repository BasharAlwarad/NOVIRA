'use client';

import { useLang } from '@/lib/i18n/lang-context';
import { RESULT_MESSAGES, translateEngineText } from '@/lib/i18n/messages/result';
import { getImprovementAdvice, type PathScore } from '@/lib/assessment-verdict';

interface ProfileImprovementAdviceProps {
  score: PathScore;
}

export function ProfileImprovementAdvice({ score }: ProfileImprovementAdviceProps) {
  const lang = useLang();
  const m = RESULT_MESSAGES[lang].advice;
  const advice = getImprovementAdvice(score);

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-900">
        {m.title}
      </p>
      {advice ? (
        <div className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-4">
          <p className="text-sm font-medium text-emerald-900">
            {translateEngineText(advice.factorLabel, lang)}
          </p>
          <p className="mt-1 text-sm leading-6 text-emerald-800">
            {translateEngineText(advice.advice, lang)}
          </p>
        </div>
      ) : (
        <p className="text-sm leading-6 text-slate-600">
          {m.strong}
        </p>
      )}
    </div>
  );
}
