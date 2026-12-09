import { describe, expect, it } from 'vitest';
import { OccupationField } from '@/types/assessment';
import { CAREER_OUTLOOK, OUTLOOK_GROUPS, careerOutlookFor, outlookSentence } from './career-outlook';

describe('career outlook data', () => {
  const slugs = new Set<string>(Object.values(OccupationField));

  it('every key is a real occupation-field slug', () => {
    for (const key of Object.keys(CAREER_OUTLOOK)) expect(slugs.has(key)).toBe(true);
  });

  it('covers the 24 curated fields and leaves out the ambiguous medical-technician', () => {
    expect(Object.keys(CAREER_OUTLOOK)).toHaveLength(24);
    expect(careerOutlookFor('medical-technician')).toBeNull();
    expect(careerOutlookFor(null)).toBeNull();
  });

  it('pay rows are 3 or 4 plausible monthly amounts that rise each year', () => {
    for (const entry of Object.values(CAREER_OUTLOOK)) {
      for (const row of entry.pay ?? []) {
        expect([3, 4]).toContain(row.perYear.length);
        row.perYear.forEach((amount, i) => {
          expect(amount).toBeGreaterThan(800);
          expect(amount).toBeLessThan(2000);
          if (i > 0) expect(amount).toBeGreaterThan(row.perYear[i - 1]);
        });
      }
    }
  });

  it('salary and shortage stay empty until hand-collected', () => {
    for (const entry of Object.values(CAREER_OUTLOOK)) {
      expect(entry.medianSalaryEur).toBeNull();
      expect(entry.shortage).toBeNull();
    }
  });

  it('outlook sentences are conditional and never personal', () => {
    for (const group of Object.values(OUTLOOK_GROUPS)) {
      const text = outlookSentence(group);
      expect(text).toMatch(/If current trends continue/);
      expect(text).not.toMatch(/\byou\b|\byour\b|chance|guarantee/i);
      expect(group.dossierUrl).toMatch(/^https:\/\/www\.bibb\.de\//);
    }
  });
});
