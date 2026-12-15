import { describe, expect, it } from 'vitest';
import { GUIDES, guidesForProfile } from '@/lib/guides';

const paths = (...args: Parameters<typeof guidesForProfile>) => guidesForProfile(...args).map((g) => g.path);

describe('guidesForProfile', () => {
  it('picks the Ausbildung guides', () => {
    expect(paths('ausbildung', false)).toEqual(['/guides/ausbildung-from-egypt', '/guides/german-level', '/guides/fake-job-offers']);
  });

  it('picks the study guides', () => {
    expect(paths('university', false)).toEqual(['/guides/study-from-egypt', '/guides/german-level', '/guides/fake-job-offers']);
  });

  it('adds recognition for a regulated field', () => {
    expect(paths('ausbildung', true)).toEqual([
      '/guides/ausbildung-from-egypt',
      '/guides/german-level',
      '/guides/recognition',
      '/guides/fake-job-offers',
    ]);
  });

  it('keeps the German level and fake-offer guides for other paths', () => {
    expect(paths('employment', false)).toEqual(['/guides/german-level', '/guides/fake-job-offers']);
    expect(paths('unsure', true)).toEqual(['/guides/german-level', '/guides/recognition', '/guides/fake-job-offers']);
  });

  it('only returns guides that exist', () => {
    const all = new Set(GUIDES.map((g) => g.path));
    for (const p of ['ausbildung', 'university', 'employment', 'unsure'] as const)
      for (const g of guidesForProfile(p, true)) expect(all.has(g.path)).toBe(true);
  });
});
