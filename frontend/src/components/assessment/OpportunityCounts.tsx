'use client';

import { useEffect, useState } from 'react';
import { fetchOpportunityCounts } from '@/lib/api/opportunity-counts';
import type { MatchTeaser, OpportunityCountsResponse } from '@/lib/contracts/opportunity-counts';
import type { ProfileSnapshot } from '@/lib/contracts/leads';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import type { Lang } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';
import { COUNTS_MESSAGES, translateEngineText } from '@/lib/i18n/messages/result';

interface OpportunityCountsProps {
  profile: ProfileSnapshot;
  // G11: lets the result page show the field's listing count in the
  // career-outlook card without a second request.
  onLoaded?: (counts: OpportunityCountsResponse) => void;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; counts: OpportunityCountsResponse };

/**
 * Real matching-opportunity counts, computed server-side against the live
 * (admin-approved) opportunities database via MatchingService — replaces
 * the old PlaceholderOpportunityCounts mock. Since 2026-12-06 (docs/product/App-Review.md
 * A6, founder's decision D2) it also shows ONE real match — title, city
 * and fit — as a concrete reason to sign up; everything else about it
 * (and every other match) still waits for signup — see SignupPrompt.tsx,
 * rendered right after this component.
 *
 * No "Job openings" card — jobs/employment matching is out of scope
 * everywhere else in the app (see CLAUDE.md), so showing a count here would
 * be the one place implying it exists.
 */
export function OpportunityCounts({ profile, onLoaded }: OpportunityCountsProps) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const lang = useLang();
  const m = COUNTS_MESSAGES[lang];

  useEffect(() => {
    let cancelled = false;

    fetchOpportunityCounts(profile)
      .then((counts) => {
        if (!cancelled) {
          setState({ status: 'loaded', counts });
          onLoaded?.(counts);
        }
      })
      .catch(() => {
        // Rate-limited or any other failure — same inline fallback either
        // way, this section just quietly doesn't show a count.
        if (!cancelled) {
          setState({ status: 'error' });
        }
      });

    return () => {
      cancelled = true;
    };
    // profile is derived fresh from localStorage answers on every render of
    // the parent page, not user-editable in place — safe to fetch once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-900">
        {m.title}
      </p>

      {state.status === 'loading' && (
        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-3xl border border-slate-200 bg-slate-50 p-4 text-center"
            >
              <div className="mx-auto h-8 w-10 rounded bg-slate-200" />
              <div className="mx-auto mt-2 h-3 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {state.status === 'error' && (
        <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
          {m.error}
        </p>
      )}

      {state.status === 'loaded' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-2xl font-semibold text-slate-900">
                {state.counts.ausbildungCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {m.ausbildung}
              </p>
              <RelatedCountNote related={state.counts.ausbildungRelatedCount} lang={lang} />
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-2xl font-semibold text-slate-900">
                {state.counts.universityCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {m.university}
              </p>
              <RelatedCountNote related={state.counts.universityRelatedCount} lang={lang} />
            </div>
          </div>
          {state.counts.topMatch && (
            <TopMatchTeaser match={state.counts.topMatch} lang={lang} />
          )}
          <p className="mt-3 text-xs text-slate-500">
            {m.note}
          </p>
        </>
      )}
    </div>
  );
}

const FIT_STYLES: Record<string, string> = {
  'Strong fit': 'bg-emerald-50 text-emerald-700',
  'Possible fit': 'bg-amber-50 text-amber-700',
  'Limited fit': 'bg-slate-100 text-slate-600',
};

// Related-field matches (docs/engineering/studies/Matching-Algorithm-Study.md §9) are counted in the
// total but named separately, so the number never reads as inflated.
function RelatedCountNote({ related, lang }: { related?: number; lang: Lang }) {
  if (!related) return null;
  return <p className="mt-0.5 text-xs text-slate-500">{COUNTS_MESSAGES[lang].related(related)}</p>;
}

function TopMatchTeaser({ match, lang }: { match: MatchTeaser; lang: Lang }) {
  const m = COUNTS_MESSAGES[lang];
  const fieldName = (slug: string) => occupationFieldName(slug, occupationFieldLabel(slug), lang);
  return (
    <div className="mt-3 rounded-3xl border border-emerald-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
        {m.topMatch(match.path === 'University')}
      </p>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">{match.title}</p>
          {match.location && <p className="mt-0.5 text-xs text-slate-500">{match.location}</p>}
          {match.targetField && (
            <p className="mt-0.5 text-xs text-slate-500">
              {m.targetField(fieldName(match.targetField))}
            </p>
          )}
          {match.relatedField && (
            <p className="mt-0.5 text-xs text-slate-500">
              {m.relatedField(fieldName(match.relatedField))}
            </p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${FIT_STYLES[match.fitLabel] ?? FIT_STYLES['Limited fit']}`}>
          {translateEngineText(match.fitLabel, lang)}
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-600">
        {m.signUp}
      </p>
    </div>
  );
}
