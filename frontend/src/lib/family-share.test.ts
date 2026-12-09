import { describe, expect, it } from 'vitest';
import { buildFamilySnapshot, familyLinkUrl, type FamilySharePlan } from '@/lib/family-share';
import { makeAnswers } from '@/lib/test-answers';
import { DesiredPath } from '@/types/assessment';

const plan: FamilySharePlan = {
  path: 'university',
  startMonth: '2027-10',
  germanLevel: 'B1',
  schoolCertificateOnly: false,
  occupationField: null,
  documents: 3,
  applications: 25,
  entered: { flight: 300, rent: null, course: 0, notAnId: 5 },
};

describe('buildFamilySnapshot', () => {
  it('keeps only filled-in costs of known ids and clamps counts', () => {
    const s = buildFamilySnapshot(plan, null);
    expect(s.entered).toEqual({ flight: 300 });
    expect(s.applications).toBe(20);
    expect(s.documents).toBe(3);
  });

  it('has no result when the assessment is not on this device', () => {
    const s = buildFamilySnapshot(plan, null);
    expect(s.verdictKind).toBeNull();
    expect(s.fit).toBeNull();
  });

  it('carries fit labels only, never scores', () => {
    const s = buildFamilySnapshot(plan, makeAnswers({ desiredPath: DesiredPath.University }));
    expect(s.verdictKind).toBe('confirmed');
    expect(s.highlightedPath).toBe('university');
    for (const v of Object.values(s.fit ?? {})) expect(['strong', 'borderline', 'weak']).toContain(v);
    expect(JSON.stringify(s)).not.toMatch(/ratio|points/);
  });

  it('carries no personal fields', () => {
    const s = buildFamilySnapshot(plan, makeAnswers({}));
    expect(Object.keys(s).sort()).toEqual(
      ['applications', 'documents', 'entered', 'fit', 'germanLevel', 'highlightedPath', 'occupationField', 'path', 'schoolCertificateOnly', 'startMonth', 'verdictKind'],
    );
  });

  it('builds the link', () => {
    expect(familyLinkUrl('https://novira.example', 'abc_-1')).toBe('https://novira.example/family/abc_-1');
  });
});
