import { describe, expect, it } from 'vitest';
import { createDefaultAssessmentAnswers, DesiredPath, LanguageLevel } from '@/types/assessment';
import { levelLabel, resultPageLanguageGaps } from '@/lib/language-path';

describe('levelLabel', () => {
  it('labels both the backend and the assessment spelling', () => {
    expect(levelLabel('B1')).toBe('B1');
    expect(levelLabel('b1')).toBe('B1');
    expect(levelLabel('C1Plus')).toBe('C1+');
    expect(levelLabel('c1-plus')).toBe('C1+');
    expect(levelLabel('Intermediate')).toBe('intermediate');
    expect(levelLabel('beginner')).toBe('basic');
  });

  it('treats none and missing as no level', () => {
    expect(levelLabel('None')).toBeNull();
    expect(levelLabel(null)).toBeNull();
  });
});

describe('resultPageLanguageGaps', () => {
  const answers = (german: LanguageLevel | null, english: LanguageLevel | null = null) => ({
    ...createDefaultAssessmentAnswers(),
    germanLevel: german,
    englishLevel: english,
  });

  it('shows German B1 for Ausbildung below B1', () => {
    expect(resultPageLanguageGaps(answers(LanguageLevel.A2), DesiredPath.Ausbildung)).toEqual([
      { language: 'German', required: LanguageLevel.B1, yours: LanguageLevel.A2 },
    ]);
  });

  it('shows nothing once the checklist says the language check is met', () => {
    expect(resultPageLanguageGaps(answers(LanguageLevel.B1), DesiredPath.Ausbildung)).toEqual([]);
    expect(resultPageLanguageGaps(answers(null, LanguageLevel.Advanced), DesiredPath.University)).toEqual([]);
  });

  it('shows both languages for university when neither is met', () => {
    const gaps = resultPageLanguageGaps(answers(LanguageLevel.A1, LanguageLevel.Intermediate), DesiredPath.University);
    expect(gaps.map((gap) => gap.language)).toEqual(['German', 'English']);
  });
});
