'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AdminUnauthorizedError,
  archiveOpportunity,
  bulkUpdateOpportunityStatus,
  checkStaleAusbildung,
  createOpportunity,
  generateUniversity,
  listOpportunities,
  syncAusbildung,
  updateOpportunityStatus,
  setOpportunityOccupationField,
  type StaleCandidate,
} from '@/lib/api/opportunities';
import type { CreateOpportunityRequest, Opportunity, OpportunityPath } from '@/lib/contracts/opportunities';
import { useAdminKey } from '@/hooks/useAdminKey';
import {
  bulkResultMessage,
  fieldCounts,
  filterListings,
  NO_FILTERS,
  selectableIds,
  type ListingFilters,
} from '@/lib/admin-listing-filters';
import { BulkActionBar, ListingFilterBar } from './_bulk-review';
import {
  AddOpportunityForm,
  computeStatusCounts,
  filterByStatus,
  OpportunityRow,
  PathTabs,
  StatusFilterTabs,
  type StatusFilter,
} from './_shared';

// One page per OpportunityPath (built 2026-08-30, replacing the old single
// page that stacked both paths' full lists on top of each other) — the
// founder wanted real navigation between Ausbildung/University plus a way
// to filter by review status instead of scrolling through everything.
// `path` is the only thing that varies between the two route files that
// render this; the Generate button's behavior branches on it internally
// since there are only ever two concrete cases.
function OpportunityPathViewContent({ path }: { path: OpportunityPath }) {
  const { adminKey, clearAdminKey } = useAdminKey();
  const [opportunities, setOpportunities] = useState<Opportunity[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateMessage, setGenerateMessage] = useState<string | null>(null);
  const [checkingStale, setCheckingStale] = useState(false);
  const [staleCandidates, setStaleCandidates] = useState<StaleCandidate[] | null>(null);
  const [staleMessage, setStaleMessage] = useState<string | null>(null);
  const [onlyMissingField, setOnlyMissingField] = useState(false);
  const [filters, setFilters] = useState<ListingFilters>(NO_FILTERS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const statusFilter = (searchParams.get('status') as StatusFilter | null) ?? 'Pending';

  const loadOpportunities = useCallback(async () => {
    setError(null);
    try {
      const data = await listOpportunities(adminKey);
      setOpportunities(data);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setError('Failed to load opportunities.');
      }
    }
  }, [adminKey, clearAdminKey]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOpportunities();
  }, [loadOpportunities]);

  const handleDecide = async (id: string, status: 'Approved' | 'Denied') => {
    try {
      const updated = await updateOpportunityStatus(adminKey, id, status);
      setOpportunities(
        (current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null
      );
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setError('Failed to update that opportunity.');
      }
    }
  };

  const toggleSelected = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Acts only on selected rows that are shown now, so a filter change never
  // decides listings the admin can't see.
  const handleBulkDecide = async (ids: string[], status: 'Approved' | 'Denied') => {
    if (ids.length === 0 || bulkBusy) return;
    const question =
      status === 'Approved'
        ? `Approve ${ids.length} listing${ids.length === 1 ? '' : 's'}? They become visible to matching users.`
        : `Deny ${ids.length} listing${ids.length === 1 ? '' : 's'}? Users will never see them.`;
    if (!window.confirm(question)) return;

    setBulkBusy(true);
    setBulkMessage(null);
    try {
      const result = await bulkUpdateOpportunityStatus(adminKey, ids, status);
      const byId = new Map(result.updated.map((o) => [o.id, o]));
      setOpportunities((current) => current?.map((item) => byId.get(item.id) ?? item) ?? null);
      setSelected((current) => new Set([...current].filter((id) => !byId.has(id))));
      setBulkMessage(bulkResultMessage(status, result.updated.length, result.skipped));
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setBulkMessage(err instanceof Error ? err.message : 'Failed to update the selected listings.');
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSetOccupationField = async (id: string, occupationField: string) => {
    try {
      const updated = await setOpportunityOccupationField(adminKey, id, occupationField);
      setOpportunities(
        (current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null
      );
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setError('Failed to set the occupation field.');
      }
    }
  };

  const handleArchive = async (id: string, reason: string | undefined) => {
    try {
      const updated = await archiveOpportunity(adminKey, id, reason);
      setOpportunities(
        (current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null
      );
      setStaleCandidates((current) => current?.filter((c) => c.opportunityId !== id) ?? current);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setError('Failed to archive that opportunity.');
      }
    }
  };

  // Ausbildung-only — looks up each Approved Bundesagentur listing by its
  // own reference number and flags the ones the API says no longer exist.
  // Never archives automatically.
  const handleCheckStale = async () => {
    if (checkingStale) return;

    setCheckingStale(true);
    setStaleMessage(null);
    try {
      const result = await checkStaleAusbildung(adminKey);
      setStaleCandidates(result.candidates);
      // Checked one by one against the Bundesagentur (2026-12-06): a
      // flagged listing is confirmed gone there, not just missing from a
      // search page.
      const parts = [
        result.candidates.length > 0
          ? `${result.candidates.length} gone from the Bundesagentur — archive them below`
          : 'none gone',
      ];
      if (result.movedToDualStudy > 0) {
        parts.push(`${result.movedToDualStudy} dual-study programmes moved to University`);
      }
      if (result.errors > 0) {
        parts.push(`${result.errors} couldn't be checked (try again later)`);
      }
      setStaleMessage(`Checked ${result.checkedCount} Approved listings — ${parts.join('; ')}.`);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setStaleMessage('Failed to check — try again.');
      }
    } finally {
      setCheckingStale(false);
    }
  };

  const handleGenerate = async () => {
    if (generating) return;

    setGenerating(true);
    setGenerateMessage(null);
    try {
      if (path === 'Ausbildung') {
        const { added } = await syncAusbildung(adminKey);
        setGenerateMessage(
          added > 0
            ? `Added ${added} new listing${added === 1 ? '' : 's'} as Pending.`
            : 'No new listings found — everything currently live was already synced.'
        );
      } else {
        const { added, fieldsResearched, fieldsSkipped, estimatedCostUsd } = await generateUniversity(adminKey);
        const costLine = `Researched ${fieldsResearched} field${fieldsResearched === 1 ? '' : 's'}${
          fieldsSkipped > 0 ? ` (${fieldsSkipped} skipped — already well covered)` : ''
        }, ~$${estimatedCostUsd.toFixed(2)} spent.`;
        setGenerateMessage(
          added > 0
            ? `Added ${added} new program${added === 1 ? '' : 's'} as Pending — verify the source link before approving. ${costLine}`
            : `No new, currently-open programs found on this run — everything found was already in the list, or nothing genuinely relevant turned up. ${costLine}`
        );
      }
      await loadOpportunities();
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setGenerateMessage('Failed to generate — try again.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleAddOpportunity = async (request: CreateOpportunityRequest) => {
    try {
      await createOpportunity(adminKey, request);
      await loadOpportunities();
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      }
      throw err;
    }
  };

  const pathOpportunities = opportunities?.filter((o) => o.path === path) ?? [];
  const counts = computeStatusCounts(pathOpportunities);
  // Listings that can't match anyone because they have no occupation field
  // (added 2026-12-06) — the live ones are what users lost when untagged
  // listings stopped matching everyone.
  const missingField = pathOpportunities.filter((o) => !o.occupationField && o.status !== 'Denied');
  const liveMissingField = missingField.filter((o) => o.status === 'Approved').length;
  const statusVisible =
    opportunities === null
      ? []
      : onlyMissingField
        ? missingField
        : filterByStatus(pathOpportunities, statusFilter);
  const visible = filterListings(statusVisible, filters);
  const visibleSelectable = selectableIds(visible);
  const selectedVisible = visibleSelectable.filter((id) => selected.has(id));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-950">{path} opportunities</h1>
          <PathTabs />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {counts.Pending} pending, {counts.Approved} approved, {counts.Denied} denied, {counts.Archived} archived.
        </p>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <StatusFilterTabs counts={counts} />
          <div className="flex items-center gap-2">
            {path === 'Ausbildung' && (
              <button
                type="button"
                onClick={handleCheckStale}
                disabled={checkingStale}
                title="Looks up each Approved listing at the Bundesagentur by its reference number — flags the ones that no longer exist there and moves dual-study programmes to University. Never archives automatically."
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {checkingStale ? 'Checking…' : 'Check for stale listings'}
              </button>
            )}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              title={
                path === 'University'
                  ? 'Searches daad.de, study-in-germany.de, and hochschulkompass.de only — see docs/engineering/studies/Matching-Algorithm-Study.md §8 for the source-credibility design.'
                  : undefined
              }
              className="rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? 'Generating…' : `Generate ${path}`}
            </button>
          </div>
        </div>
        {generateMessage && <p className="mt-2 text-xs text-slate-500">{generateMessage}</p>}
        {staleMessage && <p className="mt-2 text-xs text-slate-500">{staleMessage}</p>}

        {staleCandidates && staleCandidates.length > 0 && (
          <div className="mt-4 space-y-2 rounded-3xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold text-amber-800">
              Gone from the Bundesagentur — no longer listed there:
            </p>
            {staleCandidates.map((candidate) => (
              <div
                key={candidate.opportunityId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-2"
              >
                <p className="text-sm text-slate-700">
                  {candidate.title} — {candidate.provider}
                </p>
                <button
                  type="button"
                  onClick={() => handleArchive(candidate.opportunityId, 'Gone from the Bundesagentur (checked by reference number)')}
                  className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700"
                >
                  Archive
                </button>
              </div>
            ))}
          </div>
        )}

        {missingField.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p>
              {missingField.length} {missingField.length === 1 ? 'listing has' : 'listings have'} no occupation
              field{liveMissingField > 0 ? ` (${liveMissingField} approved)` : ''} — they match nobody until you set one.
            </p>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={onlyMissingField}
                onChange={(e) => setOnlyMissingField(e.target.checked)}
              />
              Show only these
            </label>
          </div>
        )}

        <AddOpportunityForm path={path} onSubmit={handleAddOpportunity} />

        {opportunities !== null && (
          <>
            <ListingFilterBar
              filters={filters}
              onChange={setFilters}
              fields={fieldCounts(statusVisible)}
              shown={visible.length}
              total={statusVisible.length}
            />
            <BulkActionBar
              selectableCount={visibleSelectable.length}
              selectedCount={selectedVisible.length}
              busy={bulkBusy}
              onSelectAll={() => setSelected((current) => new Set([...current, ...visibleSelectable]))}
              onClear={() => setSelected((current) => new Set([...current].filter((id) => !visibleSelectable.includes(id))))}
              onDecide={(status) => handleBulkDecide(selectedVisible, status)}
            />
            {bulkMessage && (
              <p className="mt-2 text-sm text-slate-700" role="status">
                {bulkMessage}
              </p>
            )}
          </>
        )}

        {opportunities === null ? (
          <p className="mt-8 text-sm text-slate-500">Loading…</p>
        ) : (
          <div className="mt-6 space-y-4">
            {visible.map((opportunity) => (
              <OpportunityRow
                key={opportunity.id}
                opportunity={opportunity}
                onDecide={handleDecide}
                onArchive={handleArchive}
                onSetOccupationField={handleSetOccupationField}
                selected={selected.has(opportunity.id)}
                onToggleSelected={toggleSelected}
              />
            ))}
            {visible.length === 0 && (
              <p className="text-sm text-slate-500">
                Nothing {statusFilter === 'All' ? '' : statusFilter.toLowerCase()} here.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

// useSearchParams() requires a <Suspense> boundary or the production build
// fails to prerender the route — same fix already applied to
// /auth/verify/page.tsx for the same reason.
export function OpportunityPathView({ path }: { path: OpportunityPath }) {
  return (
    <Suspense fallback={null}>
      <OpportunityPathViewContent path={path} />
    </Suspense>
  );
}
