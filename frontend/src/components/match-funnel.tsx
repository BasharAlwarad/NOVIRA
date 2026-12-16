'use client';

import type { MatchFunnel } from '@/lib/contracts/match-activity';
import { useLang } from '@/lib/i18n/lang-context';
import { MATCH_STATUS_MESSAGES } from '@/lib/i18n/messages/matches';

// The user's own progress (docs/engineering/studies/Match-Activity-Study.md §5, step 4) — Huntr's
// core "personal funnel" view, simplified to the four stages NOVIRA's
// statuses can express. Shown on /matches once the user has marked at least
// one match, so a brand-new account isn't greeted by a row of zeros.
// Everything here is what the user marked themselves; NOVIRA never sees the
// real outcome, and the card says so.
export function MatchFunnelCard({ funnel }: { funnel: MatchFunnel }) {
  const m = MATCH_STATUS_MESSAGES[useLang()];
  const marked = funnel.applied + funnel.saved + funnel.hidden;
  if (marked === 0) {
    return null;
  }

  const stages = [
    { label: m.shown, value: funnel.shown, note: null },
    { label: m.appliedStage, value: funnel.applied, note: null },
    {
      label: m.interviewStage,
      value: funnel.interview,
      note: funnel.applied > 0 ? m.ofApplications(funnel.interview, funnel.applied) : null,
    },
    {
      label: m.offerStage,
      value: funnel.offer,
      note: funnel.applied > 0 ? m.ofApplications(funnel.offer, funnel.applied) : null,
    },
  ];

  const sideCounts = [
    { label: m.waiting, value: funnel.waiting },
    { label: m.savedCount, value: funnel.saved },
    { label: m.rejectedCount, value: funnel.rejected },
    { label: m.noResponseCount, value: funnel.noResponse },
    { label: m.withdrawnCount, value: funnel.withdrawn },
    { label: m.hiddenCountLabel, value: funnel.hidden },
  ].filter((item) => item.value > 0);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5" aria-label={m.progress}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">{m.progress}</h2>
        <p className="text-xs text-slate-500">{m.basedOnMarked}</p>
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stages.map((stage, index) => (
          <li
            key={stage.label}
            className={`rounded-2xl p-3 ${index === 0 ? 'bg-slate-50' : 'bg-emerald-50/60'}`}
          >
            <p className="text-2xl font-semibold text-slate-950">{stage.value}</p>
            <p className="mt-0.5 text-xs font-medium text-slate-600">{stage.label}</p>
            {stage.note && <p className="mt-1 text-[11px] text-slate-500">{stage.note}</p>}
          </li>
        ))}
      </ol>

      {sideCounts.length > 0 && (
        <p className="mt-3 text-xs text-slate-500">
          {sideCounts.map((item) => `${item.label}: ${item.value}`).join(' · ')}
        </p>
      )}
    </section>
  );
}
