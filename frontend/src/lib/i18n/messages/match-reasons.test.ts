import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  INSIGHT_LINK_LABELS,
  INSIGHT_PREFIXES,
  insightText,
  matchFactorArabic,
  rankingNoteArabic,
} from '@/lib/i18n/messages/match-reasons';
import type { MatchInsight } from '@/lib/contracts/match-activity';

// Reads the backend's own source, so a new or reworded English sentence
// there fails here until it has Arabic in match-reasons.ts (§1.7 stage D1).
const SERVICES = resolve(__dirname, '../../../../../backend/Services');
const read = (file: string) => readFileSync(resolve(SERVICES, file), 'utf8');

const ARABIC = /[؀-ۿ]/;
const BANNED = [/نضمن|يضمن|مضمون/, /مؤهل ل/, /فرصتك|فرص قبولك|نسبة نجاح/, /نيابة عنك/];

// Sample values for each interpolation in a factor label; a new placeholder
// fails the test until it gets a sample here.
const SAMPLES: Record<string, string[]> = {
  requiredGerman: ['B1', 'Intermediate', 'C1Plus'],
  requiredEnglish: ['B2', 'Advanced'],
  verifiedSuffix: ['', ' — verified'],
  compensation: ['1100'],
  'startDate:MMM yyyy': ['Oct 2027', 'Mar 2028'],
  location: ['München', 'Frankfurt am Main'],
};

// Every label passed to new MatchFactor(...): the string literals joined,
// "{x}" placeholders kept.
function factorTemplates(source: string): string[] {
  const calls = source.match(/new MatchFactor\(\s*(?:\$?"(?:[^"\\]|\\.)*"\s*\+?\s*)+/g) ?? [];
  return calls.map((call) =>
    [...call.matchAll(/\$?"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\"/g, '"')).join(''),
  );
}

function expand(template: string): string[] {
  const placeholder = /\{([^}]+)\}/.exec(template);
  if (!placeholder) return [template];
  const samples = SAMPLES[placeholder[1]];
  if (!samples) throw new Error(`No sample for {${placeholder[1]}} in "${template}"`);
  return samples.flatMap((sample) => expand(template.replace(placeholder[0], sample)));
}

function checkArabic(english: string, arabic: string | null) {
  expect(arabic, `No Arabic for: ${english}`).not.toBeNull();
  expect(arabic).toMatch(ARABIC);
  for (const banned of BANNED) expect(arabic).not.toMatch(banned);
}

describe('match reasons in Arabic', () => {
  const templates = factorTemplates(read('MatchingService.cs'));

  it('finds the backend factor labels', () => {
    expect(templates.length).toBeGreaterThanOrEqual(12);
  });

  it.each(templates)('factor has Arabic: %s', (template) => {
    for (const english of expand(template)) {
      checkArabic(english, matchFactorArabic(english));
    }
  });

  it('keeps the figures, level and place in the Arabic', () => {
    expect(matchFactorArabic('Pays €1100/month, which helps close the financial gap')).toContain('1100 يورو');
    expect(matchFactorArabic('Meets the required German level (B1) — verified')).toContain('(B1)');
    expect(matchFactorArabic('Meets the required German level (B1) — verified')).toContain('موثّق');
    expect(matchFactorArabic('Meets the required English level (B2)')).not.toContain('موثّق');
    expect(matchFactorArabic('Starts Oct 2027, matching your preferred timeline')).toContain('أكتوبر 2027');
    expect(matchFactorArabic('Located in München, a major city — matches your location preference')).toContain('München');
  });

  it('returns null for a sentence it does not know', () => {
    expect(matchFactorArabic('Something new from the backend')).toBeNull();
  });
});

describe('ranking notes in Arabic', () => {
  const source = read('MatchPreferenceRanker.cs');
  const SAMPLE_NOTES = [
    "Shown lower: you've hidden 3 matches in Bayern because of their location.",
    'Shown lower: it asks for a higher German level than your profile shows, and language came up in 4 matches you hid or were rejected from.',
    'Shown lower: it asks for a higher German and English level than your profile shows, and language came up in 3 matches you hid or were rejected from.',
    'Shown lower: it asks for a higher English level than your profile shows, and language came up in 5 matches you hid or were rejected from.',
    "Shown lower: you've hidden 3 matches because of pay or costs, and this one's tuition is similar.",
    "Shown lower: you've hidden 4 matches because of pay or costs, and this one's pay is similar.",
  ];

  it('the backend still has exactly the three notes covered here', () => {
    expect(source.match(/\$"Shown lower:/g)).toHaveLength(3);
    const flat = source.replace(/"\s*\+\s*\$?"/g, '');
    expect(flat).toContain("Shown lower: you've hidden {stateCount} matches in {state} because of their location.");
    expect(flat).toContain(
      'Shown lower: it asks for a higher {language} level than your profile shows, and language came up in {languageSignals} matches you hid or were rejected from.',
    );
    expect(flat).toContain("Shown lower: you've hidden {payHidden.Count} matches because of pay or costs, and this one's ");
    expect(source).toContain('(tuition ? "tuition" : "pay") + " is similar."');
    expect(source).toContain('german && english ? "German and English" : german ? "German" : "English"');
  });

  it.each(SAMPLE_NOTES)('note has Arabic: %s', (note) => {
    checkArabic(note, rankingNoteArabic(note));
  });
});

describe('match suggestions in Arabic', () => {
  const source = read('MatchInsightsService.cs');
  const flat = source.replace(/"\s*\+\s*\$?"/g, '').replace(/\s+/g, ' ');

  it('every insight id prefix in the backend has Arabic', () => {
    const prefixes = [...source.matchAll(/new\(\$"(\w+):\{/g)].map((m) => m[1]).sort();
    expect(prefixes).toEqual([...INSIGHT_PREFIXES].sort());
  });

  it('every link label in the backend has Arabic', () => {
    const labels = [...new Set([...source.matchAll(/new\("([^"]+)", "(?:https?:|\/|#)/g)].map((m) => m[1]))].sort();
    expect(labels).toEqual([...INSIGHT_LINK_LABELS].sort());
  });

  // The English the Arabic was written from. A reworded backend sentence
  // fails here: update the Arabic in match-reasons.ts, then this list.
  const ENGLISH_SOURCE = [
    '"Questions about visas or residence"',
    "visa or residence. We can't advise on visa or residence questions — a licensed immigration lawyer can look at your situation. The German government's Make it in Germany portal has general information for everyone.",
    '"Documents and recognition"',
    "documents or the recognition of qualifications. Germany's official Recognition in Germany portal explains how foreign qualifications are recognised, step by step. Uploading your documents here also lets us match you on verified details.",
    '"A CV tailored to each application"',
    "You've marked {applied.Count} applications and no interviews yet. Tailoring the CV to each application is common advice: in Huntr's job-search data (Q2 2026, mostly US job seekers), applications with a tailored CV were recorded with interviews about twice as often as those without. It's no guarantee, but it's worth a try.",
    '"Matches in a field you don\'t want"',
    'You\'ve hidden {wrongField} matches as the wrong field. Your matches come from your background field and, if you add them, up to 3 fields you\'d like to move into. Keep your background as it is and add the fields you actually want under \\"Fields you\'d like to move into\\" on your profile.',
    '"Where you\'d like to be"',
    "You've hidden {location} matches because of their location, but your profile says you're open to any region or not sure yet. If you'd rather be in a major city, setting that on your profile moves city matches higher in your list (it doesn't remove the others).",
    '"Language level"',
    'Language came up in {mentions} of the matches you hid or were rejected from.',
    " None of your current matches list a higher language requirement than your profile shows, so it may be worth checking each programme's own page for language details.",
    ' {count} of your current matches ask for a higher {languageName} level than your profile shows{levelText}. Improving your {languageName} — and updating your profile, or uploading a certificate once you have one — makes those better fits.',
    'count == 1 ? $"One {what} mentioned" : $"{count} {what} mentioned"',
  ];

  it.each(ENGLISH_SOURCE)('backend still says: %s', (sentence) => {
    expect(flat).toContain(sentence);
  });

  const insight = (id: string, body: string, links: MatchInsight['links'] = []): MatchInsight => ({
    id,
    title: 'English title',
    body,
    links,
  });

  it.each(INSIGHT_PREFIXES)('%s insight renders in Arabic', (prefix) => {
    const body =
      prefix === 'language'
        ? 'Language came up in 4 of the matches you hid or were rejected from. 2 of your current matches ask for a higher German level than your profile shows (A2). Improving your German — and updating your profile, or uploading a certificate once you have one — makes those better fits.'
        : 'English body';
    const result = insightText(insight(`${prefix}:4`, body, [{ label: 'Edit your profile', href: '/account', external: false }]), 'ar');
    checkArabic(prefix, result.title);
    checkArabic(prefix, result.body);
    expect(result.body).toContain('4');
    expect(result.links[0].label).toBe('تعديل ملفك');
    expect(result.links[0].href).toBe('/account');
  });

  it('language insight keeps its numbers and level, and handles "none above"', () => {
    const withLevel = insightText(
      insight(
        'language:4',
        'Language came up in 4 of the matches you hid or were rejected from. 2 of your current matches ask for a higher German level than your profile shows (C1+). Improving…',
      ),
      'ar',
    );
    expect(withLevel.body).toContain('2 من الفرص');
    expect(withLevel.body).toContain('(C1+)');
    const none = insightText(
      insight(
        'language:3',
        "Language came up in 3 of the matches you hid or were rejected from. None of your current matches list a higher language requirement than your profile shows, so it may be worth checking each programme's own page for language details.",
      ),
      'ar',
    );
    expect(none.body).toContain('لا توجد فرصة حالية');
  });

  it('an unknown insight stays wholly English', () => {
    const unknown = insight('new-kind:3', 'Some new English body');
    expect(insightText(unknown, 'ar')).toEqual(unknown);
    expect(insightText(insight('visa:1', 'x'), 'en').title).toBe('English title');
  });
});
