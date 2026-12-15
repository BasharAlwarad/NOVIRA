'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useLang } from '@/lib/i18n/lang-context';
import { WIZARD_MESSAGES } from '@/lib/i18n/messages/assessment';

export interface SearchableSelectOption {
  label: string;
  value: string;
  description?: string;
  // Extra words the search also matches (the English name on Arabic pages).
  keywords?: string;
}

interface SearchableSelectProps {
  options: ReadonlyArray<SearchableSelectOption>;
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  // Accessible name for the search box and the list (screen readers).
  label?: string;
}

// Accessibility (docs/product/App-Review.md D1, 2026-12-06): built on the WAI-ARIA
// combobox pattern — the search box is the combobox, options are direct
// children of the listbox (no buttons inside list items, which is what
// broke it before: axe flagged 110 options without a valid parent), arrow
// keys move aria-activedescendant, Enter picks. Group headers are hidden
// from screen readers (the option labels stand on their own).
export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder: placeholderProp,
  label: labelProp,
}: SearchableSelectProps) {
  const m = WIZARD_MESSAGES[useLang()];
  const placeholder = placeholderProp ?? m.search;
  const label = labelProp ?? m.searchLabel;
  const listboxId = useId();
  const [query, setQuery] = useState('');
  // Starts on whichever option is actually selected, not always index 0 —
  // found live 2026-11-01: with a long, grouped list (110 occupation
  // fields), the real selection can sit well below the fold, and the
  // first item always carried the gray "highlighted" background regardless
  // of what was actually selected. That read as "my change didn't save"
  // even when it had — the real selection (checked, emerald-tinted) was
  // just scrolled out of view.
  const [highlightedIndex, setHighlightedIndex] = useState(() => {
    const index = options.findIndex((option) => option.value === value);
    return index >= 0 ? index : 0;
  });
  const selectedOptionRef = useRef<HTMLLIElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // Scroll the real selection into view within the dropdown's own list —
    // for the same reason as above, a highlighted-but-unselected first item
    // isn't enough when the real selection is well below the fold. Setting
    // scrollTop directly on the list, not element.scrollIntoView(), which
    // was the actual bug found live 2026-11-07: scrollIntoView walks up
    // *every* scrollable ancestor, not just the nearest one, so it was also
    // scrolling the whole page down to this field the instant /account (or
    // the assessment wizard) mounted — nothing to do with this list at all.
    const list = listRef.current;
    const option = selectedOptionRef.current;
    if (list && option) {
      list.scrollTop = option.offsetTop - list.clientHeight / 2 + option.clientHeight / 2;
    }
    // Deliberately mount-only — this is about where the list starts, not
    // something that should re-scroll on every keystroke/selection change.
  }, []);

  // Keep the keyboard-highlighted option visible while arrowing through
  // the list (only the list scrolls, never the page — see above).
  const keyboardMovedRef = useRef(false);
  useEffect(() => {
    if (!keyboardMovedRef.current) return;
    keyboardMovedRef.current = false;
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>(`[id="${listboxId}-${highlightedIndex}"]`);
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) {
      list.scrollTop = option.offsetTop;
    } else if (option.offsetTop + option.clientHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.clientHeight - list.clientHeight;
    }
  }, [highlightedIndex, listboxId]);

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return options;
    }

    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(normalizedQuery) ||
        option.description?.toLowerCase().includes(normalizedQuery) ||
        option.keywords?.toLowerCase().includes(normalizedQuery)
    );
  }, [options, query]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      keyboardMovedRef.current = true;
      setHighlightedIndex((index) =>
        Math.min(index + 1, filteredOptions.length - 1)
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      keyboardMovedRef.current = true;
      setHighlightedIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const highlighted = filteredOptions[highlightedIndex];
      if (highlighted) {
        onChange(highlighted.value);
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 shadow-sm shadow-slate-200/50 transition-all duration-200 focus-within:border-emerald-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-100">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="h-5 w-5 shrink-0 text-slate-400"
        >
          <path
            d="M9 17a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm9-1-4.35-4.35"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <input
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={
            filteredOptions[highlightedIndex] ? `${listboxId}-${highlightedIndex}` : undefined
          }
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
      </div>

      <ul
        ref={listRef}
        id={listboxId}
        role="listbox"
        aria-label={label}
        className="relative max-h-64 space-y-1 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-2 shadow-sm shadow-slate-200/50"
      >
        {filteredOptions.length === 0 ? (
          <li role="option" aria-selected={false} aria-disabled="true" className="px-4 py-3 text-sm text-slate-500">
            {m.noMatches}
          </li>
        ) : (
          filteredOptions.flatMap((option, index) => {
            const isSelected = option.value === value;
            const isHighlighted = index === highlightedIndex;
            const previousDescription = filteredOptions[index - 1]?.description;
            const showGroupHeader =
              option.description && option.description !== previousDescription;

            const items = [];
            if (showGroupHeader) {
              items.push(
                <li
                  key={`group-${option.description}`}
                  role="presentation"
                  aria-hidden="true"
                  className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase first:pt-1"
                >
                  {option.description}
                </li>
              );
            }
            items.push(
              <li
                key={option.value}
                id={`${listboxId}-${index}`}
                ref={isSelected ? selectedOptionRef : undefined}
                role="option"
                aria-selected={isSelected}
                onClick={() => onChange(option.value)}
                onMouseEnter={() => setHighlightedIndex(index)}
                className={[
                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-4 py-3 text-start text-sm font-medium transition-colors sm:text-base',
                  isSelected
                    ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200'
                    : isHighlighted
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700',
                ].join(' ')}
              >
                {option.label}
                {isSelected ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0 text-emerald-600"
                  >
                    <path
                      d="M4 10.5L8.25 14.75L16 6.25"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </li>
            );
            return items;
          })
        )}
      </ul>
    </div>
  );
}
