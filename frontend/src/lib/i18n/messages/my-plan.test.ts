import { describe, expect, it } from 'vitest';
import {
  buildPlan,
  enteredCosts,
  fixedCosts,
  monthLabel,
  planToIcs,
  type PlanInput,
  type PlanPath,
} from '@/lib/my-plan';
import { familyLinkUrl } from '@/lib/family-share';
import { ARABIC_PREFIXES, hasArabic, localizedHref } from '@/lib/i18n';
import {
  ENTERED_COSTS_AR,
  FIXED_COSTS_AR,
  PLAN_STEPS_AR,
  euroIn,
  euroRangeIn,
  localizeEnteredCosts,
  localizeFixedCosts,
  localizePlan,
  weeksAr,
} from './my-plan';

// The Arabic plan (stage D3b) must say exactly what the checked English says:
// the same steps, the same number of detail lines, the same figures, the same
// dates and sources. Every plan variant is built and compared.

const ARABIC = /[؀-ۿ]/;

// Every number in a text, thousands separators removed ("€11,904" -> 11904,
// "€1.95" -> 1 and 95), sorted. "year-1" is the English way of saying "the
// first year", written out in words in Arabic.
function numbers(text: string): number[] {
  return (text.replace(/year-1/g, '').replace(/(\d),(\d{3})/g, '$1$2').match(/\d+/g) ?? []).map(Number).sort((a, b) => a - b);
}

const PATHS: PlanPath[] = ['ausbildung', 'university'];
const VARIANTS: PlanInput[] = PATHS.flatMap((path) =>
  [null, 'A1', 'B2'].flatMap((germanLevel) =>
    [true, false].flatMap((schoolCertificateOnly) =>
      [null, 'electrician', 'nursing'].map((occupationField) => ({
        path,
        startMonth: '2027-10',
        germanLevel: germanLevel as PlanInput['germanLevel'],
        schoolCertificateOnly,
        occupationField,
      })),
    ),
  ),
);

const BANNED = [/نضمن|يضمن|مضمون/, /مؤهل ل/, /فرصتك|فرص قبولك|نسبة نجاح/, /نيابة عنك/];

function checkArabicText(text: string, where: string) {
  expect(ARABIC.test(text), `${where} is not Arabic: ${text}`).toBe(true);
  for (const pattern of BANNED) expect(pattern.test(text), `${where}: ${pattern}`).toBe(false);
}

describe('the Arabic plan steps', () => {
  it('cover every step id buildPlan can produce', () => {
    const ids = new Set(VARIANTS.flatMap((input) => buildPlan(input).map((s) => s.id)));
    expect([...ids].sort()).toEqual(Object.keys(PLAN_STEPS_AR).sort());
  });

  it.each(VARIANTS.map((v) => [`${v.path} ${v.germanLevel} school=${v.schoolCertificateOnly} ${v.occupationField}`, v]))(
    '%s: same steps, dates, sources and figures',
    (_name, input) => {
      const english = buildPlan(input as PlanInput);
      const arabic = localizePlan(english, input as PlanInput, 'ar');
      expect(arabic.map((s) => s.id)).toEqual(english.map((s) => s.id));
      english.forEach((en, i) => {
        const ar = arabic[i];
        expect(ar.startBy, en.id).toBe(en.startBy);
        expect(ar.doneBy, en.id).toBe(en.doneBy);
        expect(ar.sources, en.id).toBe(en.sources);
        expect(ar.detail.length, `${en.id} detail lines`).toBe(en.detail.length);
        checkArabicText(ar.title, `${en.id} title`);
        checkArabicText(ar.summary, `${en.id} summary`);
        expect(numbers(ar.title), `${en.id} title`).toEqual(numbers(en.title));
        expect(numbers(ar.summary), `${en.id} summary`).toEqual(numbers(en.summary));
        en.detail.forEach((line, j) => {
          checkArabicText(ar.detail[j], `${en.id} detail ${j}`);
          expect(numbers(ar.detail[j]), `${en.id} detail ${j}`).toEqual(numbers(line));
        });
      });
    },
  );

  it('leaves English untouched', () => {
    const english = buildPlan(VARIANTS[0]);
    expect(localizePlan(english, VARIANTS[0], 'en')).toBe(english);
  });
});

describe('the Arabic cost lines', () => {
  const COUNTS = [
    { documents: 0, universityApplications: 0 },
    { documents: 1, universityApplications: 1 },
    { documents: 4, universityApplications: 3 },
    { documents: 12, universityApplications: 20 },
  ];

  it('cover every fee line, with the same amounts, sources and figures', () => {
    for (const path of PATHS) {
      for (const counts of COUNTS) {
        const english = fixedCosts(path, counts);
        const arabic = localizeFixedCosts(english, counts, 'ar');
        english.forEach((en, i) => {
          expect(FIXED_COSTS_AR[en.id], en.id).toBeDefined();
          const ar = arabic[i];
          expect([ar.id, ar.min, ar.max, ar.source]).toEqual([en.id, en.min, en.max, en.source]);
          checkArabicText(ar.label, en.id);
          expect(numbers(ar.label), `${en.id} ${JSON.stringify(counts)}`).toEqual(numbers(en.label));
        });
      }
    }
  });

  it('cover every line the user fills in, with the same figures and sources', () => {
    for (const path of PATHS) {
      for (const field of [null, 'nursing']) {
        const english = enteredCosts(path, field);
        const arabic = localizeEnteredCosts(english, 'ar');
        english.forEach((en, i) => {
          expect(ENTERED_COSTS_AR[en.id], en.id).toBeDefined();
          const ar = arabic[i];
          expect([ar.id, ar.source]).toEqual([en.id, en.source]);
          checkArabicText(ar.label, en.id);
          checkArabicText(ar.hint, en.id);
          expect(numbers(`${ar.label} ${ar.hint}`), en.id).toEqual(numbers(`${en.label} ${en.hint}`));
        });
      }
    }
  });

  it('writes amounts as the page shows them', () => {
    expect(euroIn(11904, 'en')).toBe('€11,904');
    expect(euroIn(11904, 'ar')).toBe('11,904 يورو');
    expect(euroRangeIn(70, 430, 'en')).toBe('€70–€430');
    expect(euroRangeIn(75, 75, 'ar')).toBe('75 يورو');
    expect(euroRangeIn(70, 430, 'ar')).toBe('\u206670–430\u2069 يورو');
    expect(euroRangeIn(1500, 2500, 'ar')).toBe('\u20661,500–2,500\u2069 يورو');
  });
});

describe('months, weeks, the calendar file and the family link', () => {
  it('labels months in Arabic with Latin digits', () => {
    expect(monthLabel('2027-08', 'ar')).toBe('أغسطس 2027');
    expect(monthLabel('2027-08')).toBe('August 2027');
  });

  it('counts weeks with Arabic number agreement', () => {
    expect([1, 2, 3, 10, 11, 60].map(weeksAr)).toEqual([
      'أسبوع واحد',
      'أسبوعان',
      '3 أسابيع',
      '10 أسابيع',
      '11 أسبوعًا',
      '60 أسبوعًا',
    ]);
  });

  it('writes the calendar file in the page language', () => {
    const input = VARIANTS[0];
    const arabic = planToIcs(localizePlan(buildPlan(input), input, 'ar'), new Date(Date.UTC(2026, 11, 16)), 'ar');
    expect(arabic).toContain('SUMMARY:ابدأ: حجز موعد في TLScontact والتقديم على التأشيرة');
    expect(arabic).not.toMatch(/SUMMARY:(Start|Done by now)/);
    const english = planToIcs(buildPlan(input), new Date(Date.UTC(2026, 11, 16)));
    expect(english).toContain('SUMMARY:Start: Book a TLScontact appointment and apply for the visa');
  });

  it('makes an Arabic family link from the Arabic plan, same token', () => {
    expect(familyLinkUrl('https://novira.example', 'abc_123', 'ar')).toBe('https://novira.example/ar/family/abc_123');
    expect(familyLinkUrl('https://novira.example', 'abc_123')).toBe('https://novira.example/family/abc_123');
  });

  it('knows /family/<token> has an Arabic version, and nothing else under the prefix', () => {
    expect(ARABIC_PREFIXES).toContain('/family/');
    expect(hasArabic('/family/abc_123')).toBe(true);
    expect(hasArabic('/family/')).toBe(false);
    expect(hasArabic('/family')).toBe(false);
    expect(hasArabic('/families/abc')).toBe(false);
    expect(localizedHref('/family/abc_123', 'ar')).toBe('/ar/family/abc_123');
    expect(hasArabic('/my-plan')).toBe(true);
  });
});
