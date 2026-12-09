import { describe, expect, it } from 'vitest';
import { OFFER_HINT_WORDS, OFFER_QUESTIONS, hintsForText, signsShown, unsureQuestions } from './offer-check';

describe('offer check', () => {
  it('every question has a unique id and an https source', () => {
    expect(new Set(OFFER_QUESTIONS.map((q) => q.id)).size).toBe(OFFER_QUESTIONS.length);
    for (const q of OFFER_QUESTIONS) expect(q.sourceUrl).toMatch(/^https:\/\//);
  });

  it('hint words only point at real questions', () => {
    const ids = new Set(OFFER_QUESTIONS.map((q) => q.id));
    for (const id of Object.keys(OFFER_HINT_WORDS)) expect(ids.has(id)).toBe(true);
  });

  it('counts a sign only on the answer that shows it', () => {
    const signs = signsShown({ upfront: 'yes', guarantee: 'no', 'employer-findable': 'no', licence: 'yes', pressure: 'unsure' });
    expect(signs.map((q) => q.id)).toEqual(['upfront', 'employer-findable']);
    expect(unsureQuestions({ pressure: 'unsure' }).map((q) => q.id)).toEqual(['pressure']);
    expect(signsShown({})).toEqual([]);
  });

  it('finds hint words in English, Arabic and German', () => {
    const ids = (t: string) => hintsForText(t).map((h) => h.questionId);
    expect(ids('Pay the processing fees via Western Union, today only!')).toEqual(['upfront', 'payment-method', 'pressure']);
    expect(ids('تأشيرة مضمونة مع دفع الرسوم عن طريق فودافون كاش')).toEqual(['upfront', 'guarantee', 'payment-method']);
    expect(ids('Visum garantiert, Termin bei der Botschaft')).toEqual(['guarantee', 'appointment']);
  });

  it('does not match words inside other words', () => {
    expect(hintsForText('We will determine your coffee break')).toEqual([]);
    expect(hintsForText('مقدمة عن الشركة')).toEqual([]);
    expect(hintsForText('   ')).toEqual([]);
  });

  it('never says real, fake or scam in its own wording', () => {
    const text = OFFER_QUESTIONS.map((q) => `${q.question} ${q.sign}`).join(' ').toLowerCase();
    expect(text).not.toMatch(/\bscam\b|\bfake offer\b|is real|you qualify/);
  });
});
