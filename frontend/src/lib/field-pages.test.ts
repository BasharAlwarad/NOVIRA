import { describe, expect, it } from 'vitest';
import { careerOutlookFor } from '@/lib/career-outlook';
import { FIELD_PAGES, FIELD_PAGE_LINKS, fieldCountLine, fieldPage, fieldPagePath } from '@/lib/field-pages';
import { GUIDES } from '@/lib/guides';

const nursing = fieldPage('nursing')!;

describe('field pages', () => {
  it('only lists fields that have a career outlook', () => {
    for (const p of FIELD_PAGES) expect(careerOutlookFor(p.slug), p.slug).not.toBeNull();
  });

  it('gives every fact an https source', () => {
    for (const p of FIELD_PAGES)
      for (const r of p.routes)
        for (const f of r.facts) {
          expect(f.sourceUrl, f.text).toMatch(/^https:\/\//);
          expect(f.sourceName.length).toBeGreaterThan(3);
        }
  });

  it('links only guides that exist', () => {
    const paths = new Set(GUIDES.map((g) => g.path));
    for (const p of FIELD_PAGES) for (const path of p.related) expect(paths.has(path), path).toBe(true);
  });

  it('never words a fact as a personal outcome', () => {
    const text = FIELD_PAGES.flatMap((p) => [p.intro, p.description, ...p.routes.flatMap((r) => r.facts.map((f) => f.text))]).join(' ');
    expect(text).not.toMatch(/you qualify|your chances|guarantee/i);
  });

  it('builds the links from the slugs', () => {
    expect(fieldPagePath('nursing')).toBe('/fields/nursing');
    expect(FIELD_PAGE_LINKS.map((l) => l.path)).toEqual(FIELD_PAGES.map((p) => `/fields/${p.slug}`));
    expect(fieldPage('welding')).toBeNull();
    expect(fieldPage(null)).toBeNull();
  });

  it('shows the nursing embassy figures from the sheet', () => {
    const recognition = nursing.routes.find((r) => r.id === 'recognition')!.facts.map((f) => f.text).join(' ');
    expect(recognition).toContain('B2');
    expect(recognition).toContain('18 months');
    expect(recognition).toContain('€1,091');
    expect(recognition).toContain('€75');
  });
});

describe('fieldCountLine', () => {
  it('hides the line without data or with nothing open', () => {
    expect(fieldCountLine(nursing, null)).toBeNull();
    expect(fieldCountLine(nursing, { ausbildungCount: 0, universityCount: 0 })).toBeNull();
  });

  it('adds both paths and uses the singular for one', () => {
    expect(fieldCountLine(nursing, { ausbildungCount: 1, universityCount: 0 })).toMatch(/^1 nursing listing on/);
    expect(fieldCountLine(nursing, { ausbildungCount: 3, universityCount: 2 })).toMatch(/^5 nursing listings on/);
  });
});
