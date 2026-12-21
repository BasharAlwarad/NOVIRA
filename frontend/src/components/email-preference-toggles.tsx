'use client';

import { EMAIL_CATEGORIES, type EmailCategory } from '@/lib/contracts/email-preferences';
import type { Lang } from '@/lib/i18n';
import { EMAIL_PREFERENCES_MESSAGES } from '@/lib/i18n/messages/email-preferences';

// G6: one switch per email type, shared by the account card and the
// /email-preferences page. A change is saved at once by the parent.
export function EmailPreferenceToggles({
  off,
  disabled,
  lang,
  onChange,
}: {
  off: EmailCategory[];
  disabled: boolean;
  lang: Lang;
  onChange: (category: EmailCategory, enabled: boolean) => void;
}) {
  const t = EMAIL_PREFERENCES_MESSAGES[lang];
  return (
    <ul className="divide-y divide-slate-100">
      {EMAIL_CATEGORIES.map((category) => {
        const enabled = !off.includes(category);
        const id = `email-pref-${category}`;
        return (
          <li key={category} className="flex items-start justify-between gap-4 py-3">
            <label htmlFor={id} className="min-w-0 cursor-pointer">
              <span className="block text-sm font-medium text-slate-900">{t.categories[category].label}</span>
              <span className="block text-xs text-slate-600">{t.categories[category].detail}</span>
            </label>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-slate-600" aria-hidden="true">
                {enabled ? t.on : t.off}
              </span>
              <input
                id={id}
                type="checkbox"
                role="switch"
                className="toggle toggle-sm checked:border-emerald-500 checked:bg-emerald-500 checked:text-white"
                checked={enabled}
                disabled={disabled}
                onChange={(e) => onChange(category, e.target.checked)}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function withCategory(off: EmailCategory[], category: EmailCategory, enabled: boolean): EmailCategory[] {
  const rest = off.filter((c) => c !== category);
  return enabled ? rest : [...rest, category];
}
