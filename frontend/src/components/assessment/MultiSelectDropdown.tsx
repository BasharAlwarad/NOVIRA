'use client';

import { useEffect, useRef, useState } from 'react';

export interface MultiSelectDropdownOption {
  label: string;
  value: string;
  description?: string;
}

// Built 2026-11-27 (founder's own ask) — replaces the always-visible pill
// row `germanyConnection` used to render as (ProfileField's `multiSelect`
// branch, editable-profile-section.tsx — still the only multi-select
// question in the whole assessment, confirmed via a grep of
// assessment.ts's own definitions, so this component has exactly one real
// caller). Closed by default, showing a one-line summary ("Select…" / the
// one selected label / "N selected"), opening to a checklist rather than
// the 8 pills always taking up their own row — same click-to-open/click-
// outside-to-close interaction AccountNavMenu (site-nav.tsx) already uses,
// not a new pattern. Native `<select multiple>` was considered and
// rejected: it needs ctrl/cmd-click to pick more than one option and looks
// inconsistent across browsers — a real UX regression from the pill row,
// not an improvement.
export function MultiSelectDropdown({
  options,
  selectedValues,
  onChange,
  exclusiveValue,
  placeholder = 'Select…',
}: {
  options: ReadonlyArray<MultiSelectDropdownOption>;
  selectedValues: string[];
  onChange: (next: string[]) => void;
  // Selecting this value clears every other selection, and selecting any
  // other value clears this one — mirrors the pill-button version's own
  // "None" behavior (assessment.ts's `exclusiveOptionValue`).
  exclusiveValue?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const toggleOption = (optionValue: string) => {
    const isExclusive = exclusiveValue !== undefined && optionValue === exclusiveValue;
    const selected = selectedValues.includes(optionValue);
    let next: string[];
    if (isExclusive) {
      next = selected ? [] : [optionValue];
    } else if (selected) {
      next = selectedValues.filter((v) => v !== optionValue);
    } else {
      next = [...selectedValues.filter((v) => v !== exclusiveValue), optionValue];
    }
    onChange(next);
  };

  const summaryLabel =
    selectedValues.length === 0
      ? placeholder
      : selectedValues.length === 1
        ? (options.find((option) => option.value === selectedValues[0])?.label ?? placeholder)
        : `${selectedValues.length} selected`;

  return (
    <div ref={containerRef} className="relative mt-1">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-start text-sm transition focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 ${
          selectedValues.length === 0 ? 'text-slate-400' : 'text-slate-900'
        }`}
      >
        <span className="truncate">{summaryLabel}</span>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute inset-s-0 inset-e-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-lg"
        >
          {options.map((option) => {
            const selected = selectedValues.includes(option.value);
            return (
              <label
                key={option.value}
                className="flex cursor-pointer items-start gap-2 rounded-xl px-3 py-2 text-sm hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleOption(option.value)}
                  className="mt-0.5 shrink-0"
                />
                <span>
                  <span className="text-slate-900">{option.label}</span>
                  {option.description && <span className="block text-xs text-slate-500">{option.description}</span>}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
