import { describe, expect, it } from 'vitest';
import { checkEligibility } from '@/lib/eligibility-check';
import { makeAnswers } from '@/lib/test-answers';
import { DesiredPath, EducationLevel, FinancialSituation, LanguageLevel } from '@/types/assessment';

// Real German admission/visa requirements (docs/engineering/studies/Matching-Algorithm-Study.md
// §2.1/§2.2), classified met / addressable / fixed.
const statusOf = (checks: ReturnType<typeof checkEligibility>, id: string) =>
  checks?.find((c) => c.id === id)?.status;

describe('checkEligibility — university', () => {
  it('all met for a degree, B1+ German and enough savings', () => {
    const checks = checkEligibility(makeAnswers(), DesiredPath.University);
    expect(checks?.map((c) => c.status)).toEqual(['met', 'met', 'met']);
  });

  it('a school certificate alone needs a real extra step (Studienkolleg)', () => {
    const checks = checkEligibility(makeAnswers({ highestEducation: EducationLevel.HighSchool }), DesiredPath.University);
    expect(statusOf(checks, 'education-pathway')).toBe('fixed');
  });

  it('strong English alone meets the language requirement', () => {
    const checks = checkEligibility(
      makeAnswers({ germanLevel: LanguageLevel.A1, englishLevel: LanguageLevel.Advanced }),
      DesiredPath.University,
    );
    expect(statusOf(checks, 'language')).toBe('met');
  });

  it('weak German and English is addressable, not fixed', () => {
    const checks = checkEligibility(
      makeAnswers({ germanLevel: LanguageLevel.A2, englishLevel: LanguageLevel.Intermediate }),
      DesiredPath.University,
    );
    expect(statusOf(checks, 'language')).toBe('addressable');
  });

  it('low savings is addressable (scholarship or sponsor also count)', () => {
    const checks = checkEligibility(makeAnswers({ financialSituation: FinancialSituation.LessThan5000 }), DesiredPath.University);
    expect(statusOf(checks, 'financial-proof')).toBe('addressable');
  });
});

describe('checkEligibility — Ausbildung', () => {
  it('no academic or savings hurdle', () => {
    const checks = checkEligibility(
      makeAnswers({ highestEducation: EducationLevel.HighSchool, financialSituation: FinancialSituation.LessThan5000 }),
      DesiredPath.Ausbildung,
    );
    expect(statusOf(checks, 'education-pathway')).toBe('met');
    expect(statusOf(checks, 'financial-proof')).toBe('met');
  });

  it('needs German B1 — English does not substitute', () => {
    const checks = checkEligibility(
      makeAnswers({ germanLevel: LanguageLevel.A2, englishLevel: LanguageLevel.Fluent }),
      DesiredPath.Ausbildung,
    );
    expect(statusOf(checks, 'language')).toBe('addressable');
    expect(statusOf(checkEligibility(makeAnswers({ germanLevel: LanguageLevel.B1 }), DesiredPath.Ausbildung), 'language')).toBe('met');
  });
});

it('returns null for employment (out of scope, not a guess)', () => {
  expect(checkEligibility(makeAnswers(), DesiredPath.Employment)).toBeNull();
});
