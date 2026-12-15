'use client';

import { useLang } from '@/lib/i18n/lang-context';
import { RESULT_MESSAGES, translateEngineText } from '@/lib/i18n/messages/result';
import type { EvaluablePath } from '@/lib/assessment-verdict';
import { getDocumentChecklistItems } from '@/lib/result-display';

interface DocumentChecklistProps {
  highlightedPath: EvaluablePath | null;
  country: string | null;
}

export function DocumentChecklist({ highlightedPath, country }: DocumentChecklistProps) {
  const lang = useLang();
  const m = RESULT_MESSAGES[lang].documents;
  const items = getDocumentChecklistItems(highlightedPath, country);

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-900">
        {m.title}
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2 text-sm text-slate-600"
          >
            <span
              aria-hidden="true"
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300"
            />
            <span>{translateEngineText(item, lang)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        {m.note}
      </p>
    </div>
  );
}
