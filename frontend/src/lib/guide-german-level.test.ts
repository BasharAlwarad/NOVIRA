import { describe, expect, it } from 'vitest';
import { EMBASSY_CERTIFICATES, ENGLISH_SCORES, LEVEL_RULES, LEVEL_SOURCES } from '@/lib/guide-german-level';
import { AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR } from '@/lib/my-plan';

describe('German level guide data', () => {
  it('has unique rule ids and https sources', () => {
    const ids = LEVEL_RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const urls = [
      ...LEVEL_RULES.flatMap((r) => r.sources.map((s) => s.url)),
      ...ENGLISH_SCORES.map((s) => s.source.url),
      ...Object.values(LEVEL_SOURCES).map((s) => s.url),
    ];
    for (const u of urls) expect(u).toMatch(/^https:\/\//);
  });

  it('keeps the visa rule at B1 and the nursing licence at B2, each with a source', () => {
    const visa = LEVEL_RULES.find((r) => r.id === 'ausbildung-visa')!;
    expect(visa.level).toContain('B1');
    expect(visa.sources.length).toBeGreaterThan(0);
    const nursing = LEVEL_RULES.find((r) => r.id === 'nursing-licence')!;
    expect(nursing.level).toContain('B2');
    expect(nursing.sources.length).toBeGreaterThan(0);
  });

  it('reads the search-visa amount from my-plan, not a typed copy', () => {
    const search = LEVEL_RULES.find((r) => r.id === 'search-visa')!;
    expect(search.note).toContain(`€${AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR.toLocaleString('en')}`);
  });

  it('lists the five certificate providers the embassy names', () => {
    expect(EMBASSY_CERTIFICATES).toEqual(['Goethe-Institut', 'telc', 'ÖSD', 'TestDaF', 'ELC']);
  });

  it('makes no personal prediction', () => {
    const text = LEVEL_RULES.map((r) => `${r.who} ${r.level} ${r.note}`).join(' ').toLowerCase();
    for (const bad of ['you qualify', 'your chance', 'guarantee', 'you will']) expect(text).not.toContain(bad);
  });
});
