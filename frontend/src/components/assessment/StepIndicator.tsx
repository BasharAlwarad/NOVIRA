'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n/lang-context';
import { WIZARD_MESSAGES } from '@/lib/i18n/messages/assessment';

interface StepIndicatorProps {
  currentStepIndex: number;
  steps: ReadonlyArray<{ title: string }>;
  onStepSelect: (stepIndex: number) => void;
}

export function StepIndicator({
  currentStepIndex,
  steps,
  onStepSelect,
}: StepIndicatorProps) {
  const lang = useLang();
  const activeTileRef = useRef<HTMLLIElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  // Same left/right scroll-fade cue as the admin nav strip
  // (admin/layout.tsx) — found live 2026-11-09 missing here despite this
  // list having the identical "more steps off-screen" problem (14 steps,
  // only ~2-3 fit at mobile widths). Auto-centering below softens this
  // (you usually see a step on either side of the active one) but doesn't
  // help at step 1 or the last step, where there's nothing to center against.
  const [showLeftFade, setShowLeftFade] = useState(false);
  const [showRightFade, setShowRightFade] = useState(false);

  const updateFades = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    // "Left"/"right" mean start/end: right to left (Arabic), scrollLeft
    // runs from 0 down to negative values, so its size is what counts.
    const scrolled = Math.abs(el.scrollLeft);
    setShowLeftFade(scrolled > 4);
    setShowRightFade(el.scrollWidth - scrolled - el.clientWidth > 4);
  }, []);

  useEffect(() => {
    updateFades();
    window.addEventListener('resize', updateFades);
    return () => window.removeEventListener('resize', updateFades);
  }, [updateFades]);

  // Re-centers on the active tile whenever the current step changes — via
  // Next/Previous, a direct tile tap, or the step-jump navigation — so the
  // carousel only ever moves in response to actual step changes.
  useEffect(() => {
    activeTileRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
    // The smooth scroll fires its own scroll events as it animates, which
    // the onScroll handler below already catches — this just covers the
    // very first render, before any scroll event has fired at all.
    updateFades();
  }, [currentStepIndex, updateFades]);

  return (
    <nav aria-label={WIZARD_MESSAGES[lang].stepsLabel} className="relative w-full">
      {showLeftFade && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 inset-s-0 z-10 w-10 bg-gradient-to-r from-white to-transparent rtl:bg-gradient-to-l"
        />
      )}
      <ol
        ref={listRef}
        onScroll={updateFades}
        className="scrollbar-none flex gap-2 overflow-x-auto scroll-smooth pb-1"
      >
        {steps.map((step, index) => {
          const isActive = index === currentStepIndex;
          const isCompleted = index < currentStepIndex;

          return (
            <li
              key={step.title}
              ref={isActive ? activeTileRef : undefined}
              className="w-36 shrink-0 sm:w-40"
            >
              <button
                type="button"
                onClick={() => onStepSelect(index)}
                // No aria-label: the visible "2 Age" is the name (a label
                // that differs from the visible text breaks voice control —
                // axe label-content-name-mismatch, found by the browser
                // tests 2026-12-10); aria-current announces the current step.
                aria-current={isActive ? 'step' : undefined}
                className={[
                  'flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-start transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50 motion-reduce:transition-none',
                  isActive
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-sm shadow-emerald-100/80'
                    : isCompleted
                      ? 'border-emerald-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40',
                  'hover:-translate-y-0.5',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : isCompleted
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500',
                  ].join(' ')}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium sm:text-[15px]">
                    {step.title}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {showRightFade && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 inset-e-0 z-10 w-10 bg-gradient-to-l from-white to-transparent rtl:bg-gradient-to-r"
        />
      )}
    </nav>
  );
}
