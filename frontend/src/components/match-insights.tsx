'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { MatchInsight } from '@/lib/contracts/match-activity';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { MATCH_STATUS_MESSAGES } from '@/lib/i18n/messages/matches';
import { insightText } from '@/lib/i18n/messages/match-reasons';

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
  const lang = useLang();
  const m = MATCH_STATUS_MESSAGES[lang];
  const arrow = lang === 'ar' ? '←' : '→';
  const [dismissed, setDismissed] = useState<string[]>(readDismissed);

  // Arabic at display time (match-reasons.ts); ids stay the same.
  const visible = insights
    .filter((insight) => !dismissed.includes(insight.id))
    .map((insight) => insightText(insight, lang));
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
    <section className={`rounded-3xl border border-slate-200 bg-white p-5 ${className}`} aria-label={m.suggestions}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">{m.suggestions}</h2>
        <p className="text-xs text-slate-500">{m.fromMarked}</p>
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
                aria-label={m.dismissLabel(insight.title)}
              >
                {m.dismiss}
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
                      {link.label} {arrow}
                    </a>
                  ) : (
                    <Link key={link.href} href={localizedHref(link.href, lang)} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                      {link.label} {arrow}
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
