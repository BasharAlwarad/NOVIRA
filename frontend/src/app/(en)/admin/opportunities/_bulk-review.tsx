'use client';

import type { OpportunitySource } from '@/lib/contracts/opportunities';
import { NO_FIELD, type ListingFilters } from '@/lib/admin-listing-filters';
import { humanizeSlug } from './_shared';

// Bulk listing review (2026-12-21, MVP plan §1.4 G1). Filters narrow the
// list; the bar selects the Pending rows shown and approves or denies them in
// one call (POST /admin/opportunities/bulk-status). It sticks below the nav
// (z-30, under the nav's z-50; nothing else floats on the admin pages).

const SOURCES: (OpportunitySource | 'All')[] = ['All', 'Bundesagentur', 'Manual', 'AiResearch'];
const SOURCE_LABELS: Record<OpportunitySource | 'All', string> = {
  All: 'All sources',
  Bundesagentur: 'Bundesagentur',
  Manual: 'Added by hand',
  AiResearch: 'AI-researched',
};

export function ListingFilterBar({
  filters,
  onChange,
  fields,
  shown,
  total,
}: {
  filters: ListingFilters;
  onChange: (filters: ListingFilters) => void;
  fields: { field: string | null; count: number }[];
  shown: number;
  total: number;
}) {
  const filtered = filters.field !== 'All' || filters.source !== 'All' || filters.query.trim() !== '';
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <select
        aria-label="Occupation field"
        value={filters.field}
        onChange={(e) => onChange({ ...filters, field: e.target.value })}
        className="select select-sm rounded-full border-slate-200 bg-white text-slate-700"
      >
        <option value="All">All fields</option>
        {fields.map(({ field, count }) => (
          <option key={field ?? NO_FIELD} value={field ?? NO_FIELD}>
            {field ? humanizeSlug(field) : 'No occupation field'} ({count})
          </option>
        ))}
      </select>
      <select
        aria-label="Source"
        value={filters.source}
        onChange={(e) => onChange({ ...filters, source: e.target.value as ListingFilters['source'] })}
        className="select select-sm rounded-full border-slate-200 bg-white text-slate-700"
      >
        {SOURCES.map((source) => (
          <option key={source} value={source}>
            {SOURCE_LABELS[source]}
          </option>
        ))}
      </select>
      <input
        type="search"
        aria-label="Search title, provider or place"
        placeholder="Search title, provider, place"
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
        className="input input-sm min-w-0 flex-1 rounded-full border-slate-200 bg-white text-slate-700"
      />
      {filtered && (
        <button
          type="button"
          onClick={() => onChange({ field: 'All', source: 'All', query: '' })}
          className="text-xs font-semibold text-slate-500 underline underline-offset-2 hover:text-slate-700"
        >
          Clear filters
        </button>
      )}
      <p className="w-full text-xs text-slate-500">
        Showing {shown} of {total}.
      </p>
    </div>
  );
}

export function BulkActionBar({
  selectableCount,
  selectedCount,
  busy,
  onSelectAll,
  onClear,
  onDecide,
}: {
  selectableCount: number;
  selectedCount: number;
  busy: boolean;
  onSelectAll: () => void;
  onClear: () => void;
  onDecide: (status: 'Approved' | 'Denied') => void;
}) {
  if (selectableCount === 0) return null;
  const allSelected = selectedCount === selectableCount;
  return (
    <div
      className="sticky top-[73px] z-30 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur"
      data-testid="bulk-action-bar"
    >
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={() => (allSelected ? onClear() : onSelectAll())}
          className="checkbox checkbox-sm"
        />
        Select all {selectableCount} pending shown
      </label>
      <div className="flex items-center gap-2">
        <span className="text-sm text-slate-600">{selectedCount} selected</span>
        <button
          type="button"
          disabled={busy || selectedCount === 0}
          onClick={() => onDecide('Approved')}
          className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          Approve selected
        </button>
        <button
          type="button"
          disabled={busy || selectedCount === 0}
          onClick={() => onDecide('Denied')}
          className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Deny selected
        </button>
      </div>
    </div>
  );
}
