import { describe, expect, it } from 'vitest';
import {
  arabicPath,
  englishPath,
  hasArabic,
  isArabicPath,
  leadsToEnglish,
  localizedHref,
  type Messages,
} from '@/lib/i18n';
import { ARABIC_LINK_TEXT, FOOTER_MESSAGES, NAV_MESSAGES } from '@/lib/i18n/messages/chrome';
import { HOME_MESSAGES } from '@/lib/i18n/messages/home';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';
import { WIZARD_MESSAGES } from '@/lib/i18n/messages/assessment';
import { COUNTS_MESSAGES, RESULT_MESSAGES } from '@/lib/i18n/messages/result';
import { SIGNIN_MESSAGES, SIGNUP_PROMPT_MESSAGES } from '@/lib/i18n/messages/signin';
import { CAREER_MESSAGES, LANGUAGE_PATH_MESSAGES, RECOGNITION_MESSAGES } from '@/lib/i18n/messages/cards';
import {
  PLAN_PAGE_COMMON,
  TIER1_PAGE,
  TIER2_PAGE,
  TIER3_PAGE,
  TIER3_REQUEST_MESSAGES,
} from '@/lib/i18n/messages/plan-pages';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';
import {
  ACCOUNT_MESSAGES,
  ASSESSMENT_EDIT_MESSAGES,
  AUTH_VERIFY_MESSAGES,
  DELETE_ACCOUNT_MESSAGES,
  CV_DOWNLOAD_MESSAGES,
  DOCUMENTS_MESSAGES,
  MESSAGES_PANEL_MESSAGES,
  PROFILE_MESSAGES,
} from '@/lib/i18n/messages/account';
import { INTERVIEW_PRACTICE_MESSAGES } from '@/lib/i18n/messages/interview-practice';
import {
  FAMILY_SHARE_MESSAGES,
  FAMILY_VIEW_MESSAGES,
  MY_PLAN_MESSAGES,
  PLAN_SHARED_MESSAGES,
  STEP_WHEN_MESSAGES,
} from '@/lib/i18n/messages/my-plan';
import {
  MATCH_BANNER_MESSAGES,
  MATCH_STATUS_MESSAGES,
  MATCHES_MESSAGES,
  TIER3_STATUS_MESSAGES,
} from '@/lib/i18n/messages/matches';
import { FIELD_PAGE_MESSAGES, GUIDES_INDEX_MESSAGES, GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES } from '@/lib/guides';
import { EGP_NOTE, EGP_PER_EUR, EGP_RATE_DATE, formatEgp, egpRounded } from '@/lib/tier-pricing';

// Every text area of the site in both languages. Add each new messages
// file here: the checks below then cover it.
const ALL_MESSAGES: Record<string, Messages<unknown>> = {
  home: HOME_MESSAGES,
  plans: PLANS_MESSAGES,
  nav: NAV_MESSAGES,
  footer: FOOTER_MESSAGES,
  wizard: WIZARD_MESSAGES,
  result: RESULT_MESSAGES,
  counts: COUNTS_MESSAGES,
  signin: SIGNIN_MESSAGES,
  signupPrompt: SIGNUP_PROMPT_MESSAGES,
  languagePath: LANGUAGE_PATH_MESSAGES,
  recognition: RECOGNITION_MESSAGES,
  career: CAREER_MESSAGES,
  planCommon: PLAN_PAGE_COMMON,
  tier1: TIER1_PAGE,
  tier2: TIER2_PAGE,
  tier3: TIER3_PAGE,
  tier3Request: TIER3_REQUEST_MESSAGES,
  pageMeta: PAGE_META,
  guideShell: GUIDE_SHELL_MESSAGES,
  guidesIndex: GUIDES_INDEX_MESSAGES,
  fieldPage: FIELD_PAGE_MESSAGES,
  matches: MATCHES_MESSAGES,
  matchStatus: MATCH_STATUS_MESSAGES,
  matchBanner: MATCH_BANNER_MESSAGES,
  tier3Status: TIER3_STATUS_MESSAGES,
  account: ACCOUNT_MESSAGES,
  documents: DOCUMENTS_MESSAGES,
  messagesPanel: MESSAGES_PANEL_MESSAGES,
  cvDownload: CV_DOWNLOAD_MESSAGES,
  profile: PROFILE_MESSAGES,
  authVerify: AUTH_VERIFY_MESSAGES,
  assessmentEdit: ASSESSMENT_EDIT_MESSAGES,
  deleteAccount: DELETE_ACCOUNT_MESSAGES,
  interviewPractice: INTERVIEW_PRACTICE_MESSAGES,
  myPlan: MY_PLAN_MESSAGES,
  planShared: PLAN_SHARED_MESSAGES,
  stepWhen: STEP_WHEN_MESSAGES,
  familyShare: FAMILY_SHARE_MESSAGES,
  familyView: FAMILY_VIEW_MESSAGES,
};

// Walks the English and Arabic blocks side by side and lists every place
// where the Arabic is missing, empty, of another kind, or a list of another
// length. TypeScript already refuses missing keys; this also catches empty
// strings and list lengths, which the types can't see.
function differences(en: unknown, ar: unknown, path: string): string[] {
  if (typeof en === 'string') {
    if (typeof ar !== 'string') return [`${path}: not a string`];
    return ar.trim() === '' ? [`${path}: empty`] : [];
  }
  if (typeof en === 'function') {
    if (typeof ar !== 'function') return [`${path}: not a function`];
    return ar.length === en.length ? [] : [`${path}: takes ${ar.length} values, English takes ${en.length}`];
  }
  if (Array.isArray(en)) {
    if (!Array.isArray(ar)) return [`${path}: not a list`];
    if (ar.length !== en.length) return [`${path}: ${ar.length} items, English has ${en.length}`];
    return en.flatMap((item, i) => differences(item, ar[i], `${path}[${i}]`));
  }
  if (en && typeof en === 'object') {
    if (!ar || typeof ar !== 'object') return [`${path}: not an object`];
    const enKeys = Object.keys(en);
    const arKeys = Object.keys(ar);
    const extra = arKeys.filter((k) => !enKeys.includes(k)).map((k) => `${path}.${k}: not in English`);
    return [
      ...extra,
      ...enKeys.flatMap((k) =>
        differences((en as Record<string, unknown>)[k], (ar as Record<string, unknown>)[k], `${path}.${k}`),
      ),
    ];
  }
  return [];
}

// Every string in a block, functions called with sample values.
function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') return [String((value as (...a: number[]) => unknown)(5, 20, 50))];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}

describe('translations', () => {
  it.each(Object.keys(ALL_MESSAGES))('%s: Arabic has every English text, none empty', (name) => {
    const { en, ar } = ALL_MESSAGES[name];
    expect(differences(en, ar, name)).toEqual([]);
  });

  it.each(Object.keys(ALL_MESSAGES))('%s: Arabic text is written in Arabic', (name) => {
    // Catches an English line pasted into the Arabic block by mistake.
    // Brand and product names alone ("English" on the switch) are allowed.
    const notArabic = allStrings(ALL_MESSAGES[name].ar).filter(
      (s) => !/[؀-ۿ]/.test(s) && !['English', 'This page in English', 'you@example.com', 'NOVIRA'].includes(s),
    );
    expect(notArabic).toEqual([]);
  });

  it('no Arabic text promises an outcome or says "you qualify"', () => {
    // docs/legal/Legal.md §1/§3 in Arabic: يضمن/نضمن (guarantee), مؤهل لـ
    // (qualified for), فرصتك/فرص قبولك (your chances), نيابة عنك (on your behalf).
    const banned = [/نضمن|يضمن|مضمون/, /مؤهل ل/, /فرصتك|فرص قبولك|نسبة نجاح/, /نيابة عنك/];
    const texts = Object.values(ALL_MESSAGES).flatMap((m) => allStrings(m.ar));
    for (const pattern of banned) {
      expect(texts.filter((t) => pattern.test(t))).toEqual([]);
    }
  });

  it('every guide and field page has an Arabic title and summary', () => {
    for (const link of [...GUIDES, ...FIELD_PAGE_LINKS]) {
      expect(ARABIC_LINK_TEXT[link.path]?.title, link.path).toBeTruthy();
      expect(ARABIC_LINK_TEXT[link.path]?.summary, link.path).toBeTruthy();
    }
  });

  it('the English pound note and amounts read exactly as before', () => {
    expect(PLANS_MESSAGES.en.egpNote(EGP_PER_EUR, EGP_RATE_DATE)).toBe(EGP_NOTE);
    expect(PLANS_MESSAGES.en.egpAbout(5, egpRounded(5))).toBe(`about ${formatEgp(5)}`);
  });
});

describe('language paths', () => {
  it('maps between English and Arabic addresses', () => {
    expect(arabicPath('/')).toBe('/ar');
    expect(arabicPath('/guides')).toBe('/ar/guides');
    expect(englishPath('/ar')).toBe('/');
    expect(englishPath('/ar/guides')).toBe('/guides');
    expect(englishPath('/guides')).toBe('/guides');
    expect(isArabicPath('/ar')).toBe(true);
    expect(isArabicPath('/ar/x')).toBe(true);
    expect(isArabicPath('/area')).toBe(false);
  });

  it('links to the Arabic page only where one exists', () => {
    expect(hasArabic('/')).toBe(true);
    expect(localizedHref('/', 'ar')).toBe('/ar');
    expect(localizedHref('/#services', 'ar')).toBe('/ar#services');
    expect(localizedHref('/assessment', 'ar')).toBe('/ar/assessment');
    expect(localizedHref('/plans/tier-1', 'ar')).toBe('/ar/plans/tier-1');
    expect(localizedHref('/funding', 'ar')).toBe('/funding');
    expect(localizedHref('/', 'en')).toBe('/');
    expect(leadsToEnglish('/funding', 'ar')).toBe(true);
    expect(leadsToEnglish('/', 'ar')).toBe(false);
    expect(leadsToEnglish('/funding', 'en')).toBe(false);
  });
});

describe('Arabic minutes', () => {
  it('follows Arabic number agreement', () => {
    const minutes = WIZARD_MESSAGES.ar.minutes;
    expect(minutes(1)).toBe('دقيقة واحدة');
    expect(minutes(2)).toBe('دقيقتان');
    expect(minutes(4)).toBe('4 دقائق');
    expect(minutes(10)).toBe('10 دقائق');
    expect(minutes(11)).toBe('11 دقيقة');
    expect(WIZARD_MESSAGES.en.minutes(4)).toBe('4 min');
  });
});
