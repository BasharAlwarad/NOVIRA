import { describe, expect, it } from 'vitest';
import { CAREER_OUTLOOK } from '@/lib/career-outlook';
import { formatEur, trainingPayRows } from '@/lib/guide-ausbildung';
import { GUIDES } from '@/lib/guides';

describe('trainingPayRows', () => {
  const rows = trainingPayRows();

  it('lists every Career Outlook field that has pay data, and only those', () => {
    const withPay = Object.entries(CAREER_OUTLOOK).filter(([, o]) => o.pay && o.pay.length > 0).map(([f]) => f);
    expect(rows.map((r) => r.field).sort()).toEqual(withPay.sort());
    expect(rows.length).toBeGreaterThan(10);
  });

  it('takes year-1 pay from the sourced data, as a range when BIBB lists several areas', () => {
    for (const r of rows) {
      const firsts = CAREER_OUTLOOK[r.field].pay!.map((p) => p.perYear[0]);
      const expected = Math.min(...firsts) === Math.max(...firsts) ? firsts[0] : [Math.min(...firsts), Math.max(...firsts)];
      expect(r.year1).toEqual(expected);
    }
    expect(rows.find((r) => r.field === 'nursing')?.year1).toBe(CAREER_OUTLOOK.nursing.pay![0].perYear[0]);
  });

  it('is sorted by the field label', () => {
    const labels = rows.map((r) => r.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'en')));
  });
});

describe('formatEur', () => {
  it('formats one value and a range', () => {
    expect(formatEur(1048)).toBe('€1,048');
    expect(formatEur([979, 1227])).toBe('€979–€1,227');
  });
});

describe('GUIDES', () => {
  it('has unique paths under /guides/', () => {
    const paths = GUIDES.map((g) => g.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) expect(p).toMatch(/^\/guides\/[a-z0-9-]+$/);
  });
});
