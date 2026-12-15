'use client';

import { useLang } from '@/lib/i18n/lang-context';
import { RESULT_MESSAGES, translateEngineText } from '@/lib/i18n/messages/result';
import type { RequirementCheck, RequirementStatus } from '@/lib/eligibility-check';

// `fixed` was `blue` (found live 2026-11-09) — off the app's documented
// emerald/slate/red/amber/sky palette with no real reason for the one-off;
// `sky` (the established "info accent" color) covers the same "distinct
// from met/addressable, not actually an error" need.
const STATUS_STYLES: Record<RequirementStatus, string> = {
  met: 'bg-emerald-50 text-emerald-700',
  addressable: 'bg-amber-50 text-amber-700',
  fixed: 'bg-sky-50 text-sky-700',
};


interface EligibilityChecklistProps {
  checks: RequirementCheck[];
}

export function EligibilityChecklist({ checks }: EligibilityChecklistProps) {
  const lang = useLang();
  const m = RESULT_MESSAGES[lang].checklist;
  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-slate-900">
        {m.title}
      </p>
      <p className="mb-4 text-xs text-slate-500">
        {m.intro}
      </p>
      <div className="space-y-3">
        {checks.map((check) => (
          <div
            key={check.id}
            className="rounded-3xl border border-slate-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                {translateEngineText(check.label, lang)}
              </p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[check.status]}`}
              >
                {m[check.status]}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {translateEngineText(check.explanation, lang)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
