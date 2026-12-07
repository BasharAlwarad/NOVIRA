'use client';

import { useState } from 'react';
import { clearMatchStatus, setMatchStatus } from '@/lib/api/match-activity';
import type {
  MatchActivity,
  MatchStatus,
  MatchStatusReason,
} from '@/lib/contracts/match-activity';
import type { OpportunityPath } from '@/lib/contracts/opportunities';
import {
  AFTER_APPLYING_STATUSES,
  isAfterApplying,
  matchStatusLabel,
  NOT_INTERESTED_REASON_LABELS,
  reasonLabel,
  REJECTED_REASON_LABELS,
} from '@/lib/match-status';

// A green tick only where it's good news; Rejected / No response / Withdrew
// are shown plainly.
const POSITIVE_STATUSES: MatchStatus[] = ['Applied', 'Interview', 'Offer'];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// The per-match tracker on /matches (docs/engineering/studies/Match-Activity-Study.md §3, step 1).
// Replaces the old single "Mark as applied" button with a short set of
// self-reported states. Every action is one tap; a reason is always offered
// for "Not interested" and "Rejected" but never required (study §9,
// decision 1). Available on every tier — self-tracking isn't a paid feature.
export function MatchStatusAction({
  opportunityId,
  path,
  activity,
  onChanged,
}: {
  opportunityId: string;
  path: OpportunityPath;
  activity: MatchActivity | undefined;
  onChanged: (opportunityId: string, activity: MatchActivity | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Which status is waiting for its optional reason to be picked.
  const [pickingReasonFor, setPickingReasonFor] = useState<'NotInterested' | 'Rejected' | null>(null);
  const [otherNote, setOtherNote] = useState('');
  const [otherOpen, setOtherOpen] = useState(false);

  const save = async (status: MatchStatus, reason: MatchStatusReason | null = null, reasonNote: string | null = null) => {
    setBusy(true);
    setError(null);
    try {
      const result = await setMatchStatus(opportunityId, { status, reason, reasonNote });
      onChanged(opportunityId, result);
      setPickingReasonFor(null);
      setOtherOpen(false);
      setOtherNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save that.');
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    setBusy(true);
    setError(null);
    try {
      await clearMatchStatus(opportunityId);
      onChanged(opportunityId, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to undo that.');
    } finally {
      setBusy(false);
    }
  };

  const errorLine = error && <p className="mt-2 text-xs text-red-600">{error}</p>;

  if (pickingReasonFor) {
    const labels = pickingReasonFor === 'NotInterested' ? NOT_INTERESTED_REASON_LABELS : REJECTED_REASON_LABELS;
    const question = pickingReasonFor === 'NotInterested' ? 'Why not? (optional)' : 'Did they say why? (optional)';
    return (
      <div className="mt-4 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold text-slate-700">{question}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.entries(labels) as [MatchStatusReason, string][])
            .filter(([key]) => key !== 'Other')
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={busy}
                onClick={() => save(pickingReasonFor, key)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
              >
                {label}
              </button>
            ))}
          <button
            type="button"
            disabled={busy}
            onClick={() => setOtherOpen((open) => !open)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
              otherOpen
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
            }`}
          >
            Other
          </button>
        </div>
        {otherOpen && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={otherNote}
              maxLength={200}
              onChange={(e) => setOtherNote(e.target.value)}
              placeholder="A few words (optional)"
              className="min-w-0 flex-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => save(pickingReasonFor, 'Other', otherNote.trim() || null)}
              className="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-600 disabled:opacity-50"
            >
              Save
            </button>
          </div>
        )}
        <div className="mt-3 flex items-center gap-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => save(pickingReasonFor)}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Skip'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPickingReasonFor(null);
              setOtherOpen(false);
            }}
            className="text-xs text-slate-500 hover:text-slate-600 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
        {errorLine}
      </div>
    );
  }

  const undoButton = (
    <button
      type="button"
      onClick={clear}
      disabled={busy}
      className="text-xs text-slate-500 underline-offset-2 hover:text-slate-600 hover:underline disabled:cursor-not-allowed"
    >
      Undo
    </button>
  );

  // After applying: show the current state and a select to move it on.
  if (activity && isAfterApplying(activity.status)) {
    const why = reasonLabel(activity.status, activity.reason);
    return (
      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p
            className={`text-xs font-semibold ${
              POSITIVE_STATUSES.includes(activity.status) ? 'text-emerald-700' : 'text-slate-600'
            }`}
          >
            {POSITIVE_STATUSES.includes(activity.status) && '✓ '}
            {matchStatusLabel(activity.status, path)}
            {why && <span className="font-normal text-slate-500"> — {why}</span>}
          </p>
          {activity.appliedAt && (
            <p className="text-xs text-slate-500">Applied {formatDate(activity.appliedAt)}</p>
          )}
          {undoButton}
        </div>
        <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          Update
          <select
            value={activity.status}
            disabled={busy}
            onChange={(e) => {
              const next = e.target.value as MatchStatus;
              if (next === 'Rejected') {
                setPickingReasonFor('Rejected');
              } else {
                save(next);
              }
            }}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100 disabled:opacity-50"
          >
            {AFTER_APPLYING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {matchStatusLabel(status, path)}
              </option>
            ))}
          </select>
        </label>
        {errorLine}
      </div>
    );
  }

  if (activity?.status === 'NotInterested') {
    const why = reasonLabel(activity.status, activity.reason);
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold text-slate-500">
          Hidden — not interested
          {why && <span className="font-normal"> ({why}{activity.reasonNote ? `: ${activity.reasonNote}` : ''})</span>}
        </p>
        {undoButton}
        {errorLine}
      </div>
    );
  }

  // Not decided yet, or Saved.
  const saved = activity?.status === 'Saved';
  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => save('Applied')}
          disabled={busy}
          className="rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Saving…' : '✓ Mark as applied'}
        </button>
        {saved ? (
          <span className="rounded-full bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
            ★ Saved
          </span>
        ) : (
          <button
            type="button"
            onClick={() => save('Saved')}
            disabled={busy}
            className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ☆ Save
          </button>
        )}
        <button
          type="button"
          onClick={() => setPickingReasonFor('NotInterested')}
          disabled={busy}
          className="px-2 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed"
        >
          Not interested
        </button>
        {saved && undoButton}
      </div>
      {errorLine}
    </div>
  );
}
