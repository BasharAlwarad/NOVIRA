import { describe, expect, it } from 'vitest';
import type { Opportunity } from '@/lib/contracts/opportunities';
import { bulkResultMessage, fieldCounts, filterListings, NO_FIELD, NO_FILTERS, selectableIds } from './admin-listing-filters';

const listing = (overrides: Partial<Opportunity>): Opportunity =>
  ({
    id: Math.random().toString(36).slice(2),
    title: 'Ausbildung Pflegefachmann',
    provider: 'Klinikum Hannover',
    location: 'Hannover',
    source: 'Bundesagentur',
    occupationField: 'nursing',
    status: 'Pending',
    ...overrides,
  }) as Opportunity;

describe('filterListings', () => {
  const nursing = listing({ id: 'n' });
  const welding = listing({ id: 'w', title: 'Schweißer', provider: 'Metall AG', location: 'Kassel', occupationField: 'welding' });
  const untagged = listing({ id: 'u', occupationField: null, source: 'Manual' });
  const all = [nursing, welding, untagged];

  it('keeps everything without filters', () => {
    expect(filterListings(all, NO_FILTERS)).toEqual(all);
  });

  it('filters by field, by "no field", and by source', () => {
    expect(filterListings(all, { ...NO_FILTERS, field: 'welding' })).toEqual([welding]);
    expect(filterListings(all, { ...NO_FILTERS, field: NO_FIELD })).toEqual([untagged]);
    expect(filterListings(all, { ...NO_FILTERS, source: 'Manual' })).toEqual([untagged]);
  });

  it('matches every word of the text in title, provider or location, ignoring case', () => {
    expect(filterListings(all, { ...NO_FILTERS, query: 'metall kassel' })).toEqual([welding]);
    expect(filterListings(all, { ...NO_FILTERS, query: 'HANNOVER' })).toEqual([nursing, untagged]);
    expect(filterListings(all, { ...NO_FILTERS, query: 'hannover welding' })).toEqual([]);
  });
});

describe('fieldCounts and selectableIds', () => {
  it('counts fields, most common first, with untagged as null', () => {
    const list = [listing({}), listing({}), listing({ occupationField: 'welding' }), listing({ occupationField: null })];
    expect(fieldCounts(list)).toEqual([
      { field: 'nursing', count: 2 },
      { field: null, count: 1 },
      { field: 'welding', count: 1 },
    ]);
  });

  it('only Pending rows can be selected', () => {
    const list = [listing({ id: 'p' }), listing({ id: 'a', status: 'Approved' }), listing({ id: 'd', status: 'Denied' })];
    expect(selectableIds(list)).toEqual(['p']);
  });
});

describe('bulkResultMessage', () => {
  it('says what changed and groups the skipped reasons', () => {
    expect(bulkResultMessage('Approved', 12, [])).toBe('Approved 12.');
    expect(
      bulkResultMessage('Approved', 12, [{ reason: 'No occupation field.' }, { reason: 'No occupation field.' }, { reason: 'Already Denied.' }]),
    ).toBe('Approved 12. Skipped 3: 2 no occupation field, 1 already denied.');
  });
});
