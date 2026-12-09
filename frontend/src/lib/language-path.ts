import { DesiredPath, LanguageLevel, type AssessmentAnswers } from '@/types/assessment';
import type { EvaluablePath } from '@/lib/assessment-verdict';
import { checkEligibility } from '@/lib/eligibility-check';

// G2 language path (2026-12-09). Every fact here comes from
// docs/research/Language-Path-Study.md — only rows marked confirmed there,
// or a provider's existence (links, never prices: none were confirmable and
// EGP prices change fast). Update the study and LANGUAGE_PATH_CHECKED
// together when anything here changes.

export const LANGUAGE_PATH_CHECKED = 'December 2026';

export type GapLanguage = 'German' | 'English';

export interface LanguageGap {
  language: GapLanguage;
  // A level as the backend sends it ("B1", "C1Plus", "Advanced") or as the
  // assessment stores it ("b1", "c1-plus", "advanced"). Null: not given.
  required: string;
  yours: string | null;
}

export interface Provider {
  name: string;
  where: string;
  what: string;
  url: string | null;
}

// bpb glossary "Integrationskurs" (updated Aug 2025), confirmed in the study.
export const GERMAN_TIME_NOTE =
  "Germany's official integration course plans about 600 lesson hours to reach B1 from the beginning. " +
  'How long it takes depends on the course and how often you study.';
export const GERMAN_TIME_SOURCE =
  'https://www.bpb.de/kurz-knapp/lexika/glossar-migration-integration/570687/integrationskurs/';

export const GERMAN_COURSES: Provider[] = [
  {
    name: 'Goethe-Institut Kairo',
    where: 'Cairo and online',
    what: 'German courses at every level, a free placement test, and Goethe-Zertifikat exams',
    url: 'https://www.goethe.de/ins/eg/de/sta/kai/kur/all.html',
  },
  {
    name: 'Goethe-Institut Alexandria',
    where: 'Alexandria',
    what: 'German courses and Goethe-Zertifikat exams',
    url: 'https://www.goethe.de/ins/eg/de/sta/alx/kur/all.html',
  },
  {
    name: 'GUC German Centre',
    where: 'Cairo',
    what: 'Courses for adults from A1 to B1, about 150 hours per level',
    url: 'https://guc.edu.eg/en/continuing_education/german_centre/courses.aspx',
  },
  {
    name: 'MIG Academy (ÖSD centre)',
    where: 'Cairo and Alexandria',
    what: 'German courses A1 to C2',
    url: 'https://www.osd.at/en/?p=27424',
  },
];

export const GERMAN_EXAMS: Provider[] = [
  {
    name: 'Goethe-Zertifikat',
    where: 'Goethe-Institut Kairo and Alexandria',
    what: 'A1 to C2',
    url: null,
  },
  {
    name: 'telc (digital)',
    where: 'Badr University, Cairo, run by Internationaler Bund',
    what: 'A2 to C1, including a nursing exam (B1-B2 Pflege)',
    url: 'https://internationaler-bund.de/angebot/11942',
  },
  {
    name: 'ÖSD',
    where: 'MIG Academy, Cairo and Alexandria',
    what: 'A1 to C2, including a nursing exam (B2)',
    url: 'https://www.osd.at/en/?p=27424',
  },
];

export const ENGLISH_TESTS: Provider[] = [
  {
    name: 'IELTS (British Council)',
    where: 'Cairo and Alexandria',
    what: 'IELTS Academic, the test most universities ask for',
    url: 'https://www.britishcouncil.org.eg/en/exam/ielts/book-test',
  },
  {
    name: 'IELTS (IDP)',
    where: 'Cairo and Alexandria',
    what: 'IELTS Academic',
    url: 'https://ielts.idp.com/egypt/test-dates',
  },
  {
    name: 'TOEFL iBT',
    where: 'American University in Cairo, Tahrir',
    what: 'TOEFL iBT',
    url: 'https://sce.aucegypt.edu/testing-assessments/english-foreign-language-toefl-ibt',
  },
];

// "B1" / "b1" -> "B1", "C1Plus" / "c1-plus" -> "C1+", "Intermediate" ->
// "intermediate" (the casual English scale stays words, as in the assessment).
export function levelLabel(level: string | null): string | null {
  if (!level) return null;
  const key = level.toLowerCase().replace('-', '');
  if (key === 'none') return null;
  if (key === 'c1plus') return 'C1+';
  if (/^[abc][12]$/.test(key)) return key.toUpperCase();
  if (key === 'beginner') return 'basic';
  return key;
}

// The result page's version: the same rule the eligibility checklist uses
// (lib/eligibility-check.ts), so the box only appears when that check isn't met.
export function resultPageLanguageGaps(answers: AssessmentAnswers, path: EvaluablePath): LanguageGap[] {
  const languageCheck = checkEligibility(answers, path)?.find((check) => check.id === 'language');
  if (!languageCheck || languageCheck.status === 'met') return [];

  const gaps: LanguageGap[] = [{ language: 'German', required: LanguageLevel.B1, yours: answers.germanLevel }];
  if (path === DesiredPath.University) {
    gaps.push({ language: 'English', required: LanguageLevel.Advanced, yours: answers.englishLevel });
  }
  return gaps;
}
