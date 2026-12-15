'use client';

import { useLang } from '@/lib/i18n/lang-context';
import { WIZARD_MESSAGES } from '@/lib/i18n/messages/assessment';

interface EstimatedTimeProps {
  currentStep: number;
  totalSteps: number;
  minutesPerQuestion?: number;
}

export function EstimatedTime({
  currentStep,
  totalSteps,
  // One-tap questions take ~15 seconds each — 14 questions ≈ 4 minutes.
  // Was 1.5 ("20 min" on step 1), which overstated it about five times
  // and contradicted the homepage (docs/product/App-Review.md A2, 2026-12-06).
  minutesPerQuestion = 0.25,
}: EstimatedTimeProps) {
  const m = WIZARD_MESSAGES[useLang()];
  const remainingQuestions = Math.max(totalSteps - currentStep, 0);
  const estimatedMinutes = Math.max(
    Math.ceil(remainingQuestions * minutesPerQuestion),
    1
  );

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800 shadow-sm shadow-emerald-100/60">
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 rounded-full bg-emerald-500"
      />
      <span>{m.remaining}</span>
      <span className="font-semibold text-emerald-900">
        {m.minutes(estimatedMinutes)}
      </span>
    </div>
  );
}
