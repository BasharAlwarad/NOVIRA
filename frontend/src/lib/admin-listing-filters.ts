import type { Opportunity, OpportunitySource } from '@/lib/contracts/opportunities';

// Bulk listing review on the admin page (2026-12-21, MVP plan §1.4 G1):
// narrow the list by occupation field, source and text, then select the
// Pending rows shown and approve or deny them in one go.

export const NO_FIELD = '__none__';

export interface ListingFilters {
  /** 'All', NO_FIELD, or an occupation-field slug. */
  field: string;
  source: OpportunitySource | 'All';
  /** Matched against title, provider and location, case-insensitive. */
  query: string;
}

export const NO_FILTERS: ListingFilters = { field: 'All', source: 'All', query: '' };

export function filterListings(listings: Opportunity[], filters: ListingFilters): Opportunity[] {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  return listings.filter((o) => {
    if (filters.field === NO_FIELD ? o.occupationField : filters.field !== 'All' && o.occupationField !== filters.field) {
      return false;
    }
    if (filters.source !== 'All' && o.source !== filters.source) return false;
    if (words.length === 0) return true;
    const text = `${o.title} ${o.provider} ${o.location ?? ''}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/** The fields present in the list with their counts, most common first; null = no field. */
export function fieldCounts(listings: Opportunity[]): { field: string | null; count: number }[] {
  const counts = new Map<string | null, number>();
  for (const o of listings) counts.set(o.occupationField ?? null, (counts.get(o.occupationField ?? null) ?? 0) + 1);
  return [...counts.entries()]
    .map(([field, count]) => ({ field, count }))
    .sort((a, b) => b.count - a.count || (a.field ?? '').localeCompare(b.field ?? ''));
}

/** Only Pending rows can be decided in bulk. */
export function selectableIds(listings: Opportunity[]): string[] {
  return listings.filter((o) => o.status === 'Pending').map((o) => o.id);
}

/** "Approved 12. Skipped 3: 2 no occupation field, 1 already denied." */
export function bulkResultMessage(
  status: 'Approved' | 'Denied',
  updatedCount: number,
  skipped: { reason: string }[],
): string {
  const verb = status === 'Approved' ? 'Approved' : 'Denied';
  if (skipped.length === 0) return `${verb} ${updatedCount}.`;
  const byReason = new Map<string, number>();
  for (const s of skipped) {
    const reason = s.reason.replace(/\.$/, '').toLowerCase();
    byReason.set(reason, (byReason.get(reason) ?? 0) + 1);
  }
  const reasons = [...byReason.entries()].map(([reason, n]) => `${n} ${reason}`).join(', ');
  return `${verb} ${updatedCount}. Skipped ${skipped.length}: ${reasons}.`;
}
