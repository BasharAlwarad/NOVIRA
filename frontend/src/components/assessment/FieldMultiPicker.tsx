'use client';

import { useState } from 'react';
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '@/components/assessment/SearchableSelect';
import { useLang } from '@/lib/i18n/lang-context';
import { WIZARD_MESSAGES } from '@/lib/i18n/messages/assessment';

interface FieldMultiPickerProps {
  options: ReadonlyArray<SearchableSelectOption>;
  value: string[];
  onChange: (value: string[]) => void;
  max: number;
  // Accessible name for the search box.
  label: string;
  placeholder?: string;
  // Values that can't be picked here (e.g. the user's own background field).
  exclude?: ReadonlyArray<string>;
}

// Up to `max` fields as removable chips, plus an "Add a field" button that
// opens the searchable list (docs/engineering/studies/Matching-Algorithm-Study.md §10). Closed by
// default: the question is optional, and a second always-open 110-item
// list on the same step would make it feel much longer than it is.
export function FieldMultiPicker({
  options,
  value,
  onChange,
  max,
  label,
  placeholder,
  exclude = [],
}: FieldMultiPickerProps) {
  const [open, setOpen] = useState(false);
  const m = WIZARD_MESSAGES[useLang()];
  const labelFor = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const available = options.filter((o) => !value.includes(o.value) && !exclude.includes(o.value));
  const atMax = value.length >= max;

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={m.selected(label)}>
          {value.map((v) => (
            <li key={v}>
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x !== v))}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
                aria-label={m.remove(labelFor(v))}
              >
                {labelFor(v)}
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {atMax ? (
        <p className="text-xs text-slate-500">{m.maxReached(max)}</p>
      ) : open ? (
        <div className="space-y-2">
          <SearchableSelect
            options={available}
            value={null}
            onChange={(picked) => {
              onChange([...value, picked]);
              setOpen(false);
            }}
            placeholder={placeholder}
            label={label}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-sm font-medium text-slate-600 underline-offset-4 hover:underline"
          >
            {m.cancel}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-emerald-400 hover:text-emerald-800"
        >
          + {value.length === 0 ? m.addField : m.addAnotherField}
        </button>
      )}
    </div>
  );
}
