import { describe, expect, it } from 'vitest';
import { EMAIL_CATEGORIES, isEmailCategory } from '@/lib/contracts/email-preferences';
import { EMAIL_PREFERENCES_MESSAGES } from '@/lib/i18n/messages/email-preferences';
import { withCategory } from '@/components/email-preference-toggles';

// G6 notification email settings.
const ARABIC = /[؀-ۿ]/;

describe('email preference messages', () => {
  it('names every email type in both languages, Arabic in Arabic', () => {
    for (const category of EMAIL_CATEGORIES) {
      expect(EMAIL_PREFERENCES_MESSAGES.en.categories[category].label).toBeTruthy();
      expect(EMAIL_PREFERENCES_MESSAGES.ar.categories[category].label).toMatch(ARABIC);
      expect(EMAIL_PREFERENCES_MESSAGES.ar.categories[category].detail).toMatch(ARABIC);
    }
  });
});

describe('withCategory', () => {
  it('turns a type off once and back on', () => {
    const off = withCategory(withCategory([], 'WeeklyDigest', false), 'WeeklyDigest', false);
    expect(off).toEqual(['WeeklyDigest']);
    expect(withCategory(off, 'WeeklyDigest', true)).toEqual([]);
  });

  it('accepts only the backend type names', () => {
    expect(isEmailCategory('CvDelivered')).toBe(true);
    expect(isEmailCategory('Marketing')).toBe(false);
    expect(isEmailCategory(null)).toBe(false);
  });
});
