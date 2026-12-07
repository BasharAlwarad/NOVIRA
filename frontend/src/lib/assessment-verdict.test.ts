import { describe, expect, it } from 'vitest';
import { computeVerdict } from '@/lib/assessment-verdict';
import { makeAnswers } from '@/lib/test-answers';
import {
  DesiredPath,
  EducationLevel,
  FinancialSituation,
  LanguageCertificateStatus,
  LanguageLevel,
  OccupationField,
  WorkExperience,
} from '@/types/assessment';

// The Tier 1 rules engine (docs/engineering/studies/Matching-Algorithm-Study.md). These pin the
// outcome shapes, not exact scores, so weight tuning doesn't break them
// unless it changes what a user is told.
const weakProfile = {
  highestEducation: EducationLevel.HighSchool,
  occupationField: OccupationField.Nursing,
  workExperience: WorkExperience.None,
  germanLevel: LanguageLevel.A1,
  englishLevel: LanguageLevel.Beginner,
  languageCertificate: LanguageCertificateStatus.None,
  financialSituation: FinancialSituation.LessThan5000,
};

describe('computeVerdict', () => {
  it('confirms a stated path that fits strongly', () => {
    const verdict = computeVerdict(makeAnswers({ desiredPath: DesiredPath.University }));
    expect(verdict).toMatchObject({ kind: 'confirmed', path: DesiredPath.University });
  });

  it('suggests a stronger path when the stated one is not strong', () => {
    const verdict = computeVerdict(makeAnswers({ desiredPath: DesiredPath.Ausbildung }));
    expect(verdict.kind).toBe('alternative');
    if (verdict.kind === 'alternative') {
      expect(verdict.statedPath).toBe(DesiredPath.Ausbildung);
      expect(verdict.suggestedPath).not.toBe(DesiredPath.Ausbildung);
    }
  });

  it('suggests the best path when the user is unsure', () => {
    const verdict = computeVerdict(makeAnswers({ desiredPath: DesiredPath.Unsure }));
    expect(verdict.kind).toBe('suggested');
  });

  it('stays unclear instead of overclaiming for a weak profile', () => {
    const verdict = computeVerdict(makeAnswers({ ...weakProfile, desiredPath: DesiredPath.University }));
    expect(verdict.kind).toBe('unclear');
    expect(verdict.scores.every((s) => s.fit !== 'strong')).toBe(true);
  });

  it('scores all three paths with ratios between 0 and 1', () => {
    for (const answers of [makeAnswers(), makeAnswers(weakProfile)]) {
      const { scores } = computeVerdict(answers);
      expect(scores.map((s) => s.path).sort()).toEqual(
        [DesiredPath.Ausbildung, DesiredPath.Employment, DesiredPath.University].sort(),
      );
      for (const s of scores) {
        expect(s.ratio).toBeGreaterThanOrEqual(0);
        expect(s.ratio).toBeLessThanOrEqual(1);
      }
    }
  });

  it('a better German level never lowers the Ausbildung score', () => {
    const ausbildung = (level: LanguageLevel) =>
      computeVerdict(makeAnswers({ ...weakProfile, germanLevel: level })).scores.find(
        (s) => s.path === DesiredPath.Ausbildung,
      )!.ratio;
    const levels = [LanguageLevel.A1, LanguageLevel.A2, LanguageLevel.B1, LanguageLevel.B2, LanguageLevel.C1];
    const ratios = levels.map(ausbildung);
    for (let i = 1; i < ratios.length; i++) expect(ratios[i]).toBeGreaterThanOrEqual(ratios[i - 1]);
  });
});
