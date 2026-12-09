import { describe, expect, it } from 'vitest';
import { OccupationField } from '@/types/assessment';
import { REGULATED_FIELDS, regulatedField } from '@/lib/recognition';

describe('regulated fields (G3)', () => {
  it('every key is a real occupation-field slug', () => {
    const slugs = new Set<string>(Object.values(OccupationField));
    for (const key of Object.keys(REGULATED_FIELDS)) {
      expect(slugs.has(key), key).toBe(true);
    }
  });

  it('has the 11 health professions from the BMG list, three of them nursing', () => {
    expect(Object.keys(REGULATED_FIELDS)).toHaveLength(11);
    expect(Object.entries(REGULATED_FIELDS).filter(([, f]) => f.nursing).map(([k]) => k).sort()).toEqual([
      'elderly-care',
      'nursing',
      'pediatric-nursing',
    ]);
  });

  it('returns null for unregulated, unchecked or missing fields', () => {
    expect(regulatedField('dental-assistant')).toBeNull();
    expect(regulatedField('school-teaching')).toBeNull();
    expect(regulatedField('electrician')).toBeNull();
    expect(regulatedField(null)).toBeNull();
    expect(regulatedField('nursing')?.germanName).toBe('Pflegefachfrau / Pflegefachmann');
  });
});
