import { describe, expect, it } from 'vitest';
import { INTERVIEW_QUESTIONS } from '@/lib/interview-guide';
import { INTERVIEW_PRACTICE_MESSAGES, INTERVIEW_QUESTIONS_AR } from '@/lib/i18n/messages/interview-practice';

const ARABIC = /[؀-ۿ]/;

describe('interview practice in Arabic (§1.7 stage D3)', () => {
  it('every interview question has its meaning in Arabic, and a tip where the English has one', () => {
    for (const question of INTERVIEW_QUESTIONS) {
      const arabic = INTERVIEW_QUESTIONS_AR[question.id];
      expect(arabic, question.id).toBeDefined();
      expect(arabic.meaning, question.id).toMatch(ARABIC);
      expect(arabic.tip === null, question.id).toBe(question.tip === null);
      if (arabic.tip) expect(arabic.tip).toMatch(ARABIC);
    }
    expect(Object.keys(INTERVIEW_QUESTIONS_AR).sort()).toEqual(INTERVIEW_QUESTIONS.map((q) => q.id).sort());
  });

  it('keeps the English as it was', () => {
    expect(INTERVIEW_PRACTICE_MESSAGES.en.left(7, 10)).toBe('7 of 10 answers left for the next 24 hours');
    expect(INTERVIEW_PRACTICE_MESSAGES.en.feedbackLanguageNote).toBe('');
  });

  it('the Arabic keeps the data notice: the provider, the country, nothing kept', () => {
    const notice = INTERVIEW_PRACTICE_MESSAGES.ar.notice;
    expect(notice).toContain('Anthropic');
    expect(notice).toContain('الولايات المتحدة');
    expect(notice).toContain('لا تحتفظ');
  });
});
