'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { MatchInsight } from '@/lib/contracts/match-activity';

const DISMISSED_KEY = 'novira.matchInsights.dismissed';

function readDismissed(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

// Suggestions from the user's own match history (docs/engineering/studies/Match-Activity-Study.md
// step 5). The wording comes from the backend (MatchInsightsService.cs),
// where the rules and their legal-scope limits live. Each tip can be
// dismissed; that's remembered in this browser only, and a tip comes back
// only if the count behind it changes (its id includes the count).
export function MatchInsightsCard({ insights, className = '' }: { insights: MatchInsight[]; className?: string }) {
  const [dismissed, setDismissed] = useState<string[]>(readDismissed);

  const visible = insights.filter((insight) => !dismissed.includes(insight.id));
  if (visible.length === 0) {
    return null;
  }

  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    try {
      window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // Private mode etc. — the tip just stays hidden until reload.
    }
  };

  return (
    <section className={`rounded-3xl border border-slate-200 bg-white p-5 ${className}`} aria-label="Suggestions for you">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Suggestions for you</h2>
        <p className="text-xs text-slate-500">From what you&apos;ve marked</p>
      </div>
      <ul className="mt-3 space-y-3">
        {visible.map((insight) => (
          <li key={insight.id} className="rounded-2xl bg-slate-50 p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">{insight.title}</p>
              <button
                type="button"
                onClick={() => dismiss(insight.id)}
                className="shrink-0 text-xs text-slate-500 hover:text-slate-600"
                aria-label={`Dismiss: ${insight.title}`}
              >
                Dismiss
              </button>
            </div>
            <p className="mt-1 text-sm leading-6 text-slate-600">{insight.body}</p>
            {insight.links.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {insight.links.map((link) =>
                  link.external ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      {link.label} ↗
                    </a>
                  ) : link.href.startsWith('#') ? (
                    <a key={link.href} href={link.href} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                      {link.label} →
                    </a>
                  ) : (
                    <Link key={link.href} href={link.href} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                      {link.label} →
                    </Link>
                  )
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
