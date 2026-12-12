// Data for /guides/german-level (MVP plan §1.6 item 3, guide 2). Facts
// from docs/research/Language-Path-Study.md, Recognition-Study.md and the
// German Embassy Cairo's Ausbildung leaflet (August 2026, read 2026-12-12).
// Who asks for which level, kept apart: the legal minimum for a visa is not
// the same thing as what a company or university asks for.
import {
  AUSBILDUNG_SEARCH_AGE_BELOW,
  AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR,
  AUSBILDUNG_SEARCH_MONTHS,
  SOURCES,
  type Source,
} from '@/lib/my-plan';
import { RECOGNITION_SOURCES } from '@/lib/recognition';

export const GERMAN_LEVEL_CHECKED = 'December 2026';

export const LEVEL_SOURCES = {
  nursingGerman: {
    name: 'Regierungspräsidium Baden-Württemberg, language skills for health professions',
    url: RECOGNITION_SOURCES.nursingGerman,
  },
  guc: {
    name: 'GUC German Centre, courses',
    url: 'https://guc.edu.eg/en/continuing_education/german_centre/courses.aspx',
  },
  ieltsCefr: {
    name: 'IELTS, IELTS and the CEFR',
    url: 'https://ielts.org/organisations/ielts-for-organisations/compare-ielts/ielts-and-the-cefr',
  },
  toeflScale: {
    name: 'ETS, TOEFL iBT score scale update',
    url: 'https://ets.org/toefl/institutions/ibt/score-scale-update.html',
  },
} satisfies Record<string, Source>;

export interface LevelRule {
  id: string;
  who: string;
  level: string;
  note: string;
  sources: Source[];
}

// The certificates the embassy lists, written as on its leaflet.
export const EMBASSY_CERTIFICATES = ['Goethe-Institut', 'telc', 'ÖSD', 'TestDaF', 'ELC'];

export const LEVEL_RULES: LevelRule[] = [
  {
    id: 'ausbildung-visa',
    who: 'Visa to start an Ausbildung',
    level: 'German B1',
    note: 'Asked for by the German Embassy in Cairo, with a certificate it accepts.',
    sources: [SOURCES.ausbildungLeaflet],
  },
  {
    id: 'search-visa',
    who: 'Visa to look for a training place in Germany',
    level: 'German B1',
    note: `Also: under ${AUSBILDUNG_SEARCH_AGE_BELOW} when you apply, and a blocked account with at least €${AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR.toLocaleString('en')} a month for ${AUSBILDUNG_SEARCH_MONTHS} months.`,
    sources: [SOURCES.ausbildungLeaflet],
  },
  {
    id: 'company',
    who: 'The training company or vocational school',
    level: 'What its listing says',
    note: 'A company can ask for more than B1. Many listings state no level at all; then ask the company.',
    sources: [],
  },
  {
    id: 'studienkolleg',
    who: 'Studienkolleg Ägypten (Goethe-Institut), the preparatory year before a German degree',
    level: 'German B1 to start',
    note: 'For school-leavers whose certificate gives no direct university access.',
    sources: [SOURCES.studienkolleg],
  },
  {
    id: 'degree-german',
    who: 'A German-taught degree',
    level: 'Set by each university',
    note: 'Each programme states its own level and the certificates it accepts. Check the programme page.',
    sources: [],
  },
  {
    id: 'degree-english',
    who: 'An English-taught degree',
    level: 'English, set by each university',
    note: 'Each programme names the English tests and scores it accepts. Check the programme page.',
    sources: [],
  },
  {
    id: 'nursing-licence',
    who: 'Working as a nurse with a qualification from Egypt (recognition)',
    level: 'German B2, normally',
    note: 'For the licence to work as a nurse in Germany, with listed exceptions. Training as a nurse in Germany is an Ausbildung and follows the B1 visa rule above.',
    sources: [LEVEL_SOURCES.nursingGerman],
  },
];

// English test scores against the CEFR, from the test makers themselves.
export const ENGLISH_SCORES = [
  { test: 'IELTS', fact: 'C1 falls between band 6.5 and 7.', source: LEVEL_SOURCES.ieltsCefr },
  {
    test: 'TOEFL iBT',
    fact: 'Since 21 January 2026 scored 1 to 6: B2 is 4 to 4.5, C1 is 5 to 5.5.',
    source: LEVEL_SOURCES.toeflScale,
  },
];
