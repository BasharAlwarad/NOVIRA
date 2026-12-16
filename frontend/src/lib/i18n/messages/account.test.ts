import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_MESSAGES,
  DELETE_ACCOUNT_MESSAGES,
  DELETION_REASON_VALUES,
  DOCUMENTS_MESSAGES,
  MESSAGES_PANEL_MESSAGES,
  PROFILE_MESSAGES,
  SUMMARY_REASONS_AR,
  planName,
} from '@/lib/i18n/messages/account';

// The account area in Arabic (§1.7 stage D2).

const ARABIC = /[؀-ۿ]/;
const BANNED = [/نضمن|يضمن|مضمون/, /مؤهل ل/, /فرصتك|فرص قبولك|نسبة نجاح/, /نيابة عنك/];

// The reasons the backend gives for a disabled "AI summary" button: read
// from its source, so a new or reworded reason fails here until it has
// Arabic in SUMMARY_REASONS_AR.
const INTAKE_ENDPOINTS = resolve(__dirname, '../../../../../backend/Endpoints/IntakeEndpoints.cs');

function summaryReasons(): string[] {
  const source = readFileSync(INTAKE_ENDPOINTS, 'utf8');
  return [...source.matchAll(/return \(false, "((?:[^"\\]|\\.)*)"\)/g)].map((m) => m[1].replace(/\\"/g, '"'));
}

describe('backend summary reasons', () => {
  it('finds the reasons in IntakeEndpoints.cs', () => {
    expect(summaryReasons().length).toBeGreaterThanOrEqual(3);
  });

  it('every reason has Arabic', () => {
    const missing = summaryReasons().filter((reason) => !SUMMARY_REASONS_AR[reason]);
    expect(missing).toEqual([]);
  });

  it('the Arabic is Arabic and keeps the wording rules', () => {
    for (const text of Object.values(SUMMARY_REASONS_AR)) {
      expect(text).toMatch(ARABIC);
      for (const banned of BANNED) expect(text).not.toMatch(banned);
    }
  });
});

describe('account wording', () => {
  it('keeps the English as it was', () => {
    const en = ACCOUNT_MESSAGES.en;
    expect(en.checkout('new', 'Bronze', '4 January 2027', false)).toBe(
      'Payment confirmed — welcome to Bronze. Your plan is active until 4 January 2027.',
    );
    expect(en.checkout('renewed', 'Silver', '4 January 2027', false)).toBe(
      'Payment confirmed — your Silver plan has been renewed and is now active until 4 January 2027.',
    );
    expect(en.checkout('already', 'Gold', '4 January 2027', true)).toBe(
      'This payment has already been confirmed. Your Gold plan is active — your next monthly fee is due on 4 January 2027.',
    );
    expect(en.checkout('new', 'Bronze', null, false)).toBe('Payment confirmed — welcome to Bronze. Your plan is active.');
    expect(en.docsNeedLook(1)).toBe('1 document need another look');
    expect(en.docsNeedLook(2)).toBe('2 documents need another look');
    expect(en.amount(2000)).toBe('€2,000');
    expect(PROFILE_MESSAGES.en.entriesAdded(1)).toBe('1 entry added');
    expect(PROFILE_MESSAGES.en.entriesAdded(3)).toBe('3 entries added');
    expect(PROFILE_MESSAGES.en.changeLabel('Occupation field')).toBe('Change occupation field');
    expect(MESSAGES_PANEL_MESSAGES.en.download(null)).toBe('⬇ Download');
    expect(MESSAGES_PANEL_MESSAGES.en.download('CV.pdf')).toBe('⬇ Download CV.pdf');
    expect(DOCUMENTS_MESSAGES.en.types.EducationCertificate).toBe('Education Certificate');
  });

  it('names the plans in both languages', () => {
    expect(['Free', 'Tier1', 'Tier2', 'Tier3'].map((t) => planName(t as 'Free', 'en'))).toEqual([
      'Free',
      'Bronze',
      'Silver',
      'Gold',
    ]);
    expect(planName('Tier2', 'ar')).toMatch(ARABIC);
  });

  it('the Arabic shows the date and plan it is given', () => {
    const text = ACCOUNT_MESSAGES.ar.checkout('renewed', 'فضي', '4 يناير 2027', false);
    expect(text).toContain('فضي');
    expect(text).toContain('4 يناير 2027');
  });

  it('only the Arabic page asks for the CV in English or German, and says messages come in English', () => {
    expect(PROFILE_MESSAGES.en.cvLanguageNote).toBe('');
    expect(PROFILE_MESSAGES.ar.cvLanguageNote).toMatch(/الإنجليزية أو الألمانية/);
    expect(MESSAGES_PANEL_MESSAGES.en.englishNote).toBe('');
    expect(MESSAGES_PANEL_MESSAGES.ar.englishNote).toMatch(ARABIC);
  });
});

describe('account deletion', () => {
  it('shows one label per reason, and the English labels are the values the backend counts', () => {
    expect(DELETE_ACCOUNT_MESSAGES.en.reasons).toEqual([...DELETION_REASON_VALUES]);
    expect(DELETE_ACCOUNT_MESSAGES.ar.reasons).toHaveLength(DELETION_REASON_VALUES.length);
  });

  it('only the Arabic page says the confirmation email is in English', () => {
    expect(DELETE_ACCOUNT_MESSAGES.en.emailNote).toBe('');
    expect(DELETE_ACCOUNT_MESSAGES.ar.emailNote).toMatch(ARABIC);
  });
});
