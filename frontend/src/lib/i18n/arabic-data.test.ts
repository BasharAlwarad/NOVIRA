import { describe, expect, it } from 'vitest';
import {
  ASSESSMENT_QUESTION_DEFINITIONS,
  ASSESSMENT_STEP_DEFINITIONS,
  DesiredPath,
  createDefaultAssessmentAnswers,
  type AssessmentAnswers,
  type AssessmentOption,
} from '@/types/assessment';
import { computeVerdict, getImprovementAdvice, type EvaluablePath } from '@/lib/assessment-verdict';
import { checkEligibility } from '@/lib/eligibility-check';
import {
  DOCUMENT_CHECKLISTS,
  FIT_LABELS,
  GENERAL_DOCUMENT_CHECKLIST,
  PATH_NAMES,
  getDocumentChecklistItems,
} from '@/lib/result-display';
import { ORIGIN_COUNTRY_DOCUMENT_REQUIREMENTS } from '@/lib/origin-country-requirements';
import { CAREER_OUTLOOK, CAREER_OUTLOOK_CHECKED, NURSING_PAY_SOURCE, OUTLOOK_GROUPS, QUBE_SOURCE_NAME, TRAINING_PAY_SOURCE, outlookSentence } from '@/lib/career-outlook';
import { ENGLISH_TESTS, GERMAN_COURSES, GERMAN_EXAMS, LANGUAGE_PATH_CHECKED, levelLabel } from '@/lib/language-path';
import { RECOGNITION_CHECKED, RECOGNITION_HELP, REGULATED_FIELDS } from '@/lib/recognition';
import { QUESTIONS_AR, STEPS_AR, localizedQuestionDefinitions } from '@/lib/i18n/messages/assessment';
import { OCCUPATION_FIELDS_AR, OCCUPATION_GROUPS_AR } from '@/lib/i18n/messages/occupation-fields';
import { ENGINE_TEXT_AR } from '@/lib/i18n/messages/result';
import { CAREER_TEXT_AR, CHECKED_AR, GERMAN_NAME_AR, LEVEL_WORDS_AR, PROVIDERS_AR } from '@/lib/i18n/messages/cards';

// §1.7 stage B: the Arabic for data that lives outside the messages
// blocks (questions, fields, rules-engine sentences, the fact cards).
// messages.test.ts covers the messages blocks themselves.

const ARABIC = /[؀-ۿ]/;
const BANNED = [/نضمن|يضمن|مضمون/, /مؤهل ل/, /فرصتك|فرص قبولك|نسبة نجاح/, /نيابة عنك/];

type Definition = (typeof ASSESSMENT_QUESTION_DEFINITIONS)[number];
const optionsOf = (d: Definition): readonly AssessmentOption[] =>
  'options' in d && d.options ? (d.options as readonly AssessmentOption[]) : [];
const isFieldQuestion = (id: string) => id === 'occupationField' || id === 'targetOccupationFields';

describe('assessment in Arabic', () => {
  it('every question has an Arabic label and prompt, and help text where English has one', () => {
    const missing: string[] = [];
    for (const d of ASSESSMENT_QUESTION_DEFINITIONS) {
      const ar = QUESTIONS_AR[d.id];
      if (!ar?.label || !ar.prompt) missing.push(`${d.id}: label/prompt`);
      if ('helpText' in d && d.helpText && !ar?.helpText) missing.push(`${d.id}: helpText`);
      if ('placeholder' in d && d.placeholder && !ar?.placeholder) missing.push(`${d.id}: placeholder`);
    }
    expect(missing).toEqual([]);
  });

  it('every option has Arabic', () => {
    const missing: string[] = [];
    for (const d of ASSESSMENT_QUESTION_DEFINITIONS) {
      for (const o of optionsOf(d)) {
        const value = String(o.value);
        if (isFieldQuestion(d.id)) {
          if (!OCCUPATION_FIELDS_AR[value]) missing.push(`field ${value}`);
          if (o.description && !OCCUPATION_GROUPS_AR[o.description]) missing.push(`group ${o.description}`);
        } else {
          const ar = QUESTIONS_AR[d.id]?.options?.[value];
          if (!ar?.label) missing.push(`${d.id}.${value}`);
          if (o.description && !ar?.description) missing.push(`${d.id}.${value}: description`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('every step has an Arabic title and description', () => {
    const missing = ASSESSMENT_STEP_DEFINITIONS.filter((s) => !STEPS_AR[s.id]?.title || !STEPS_AR[s.id]?.description);
    expect(missing.map((s) => s.id)).toEqual([]);
  });

  it('the Arabic questions keep every id, value and rule of the English ones', () => {
    const ar = localizedQuestionDefinitions('ar');
    expect(ar.map((d) => d.id)).toEqual(ASSESSMENT_QUESTION_DEFINITIONS.map((d) => d.id));
    ar.forEach((d, i) => {
      expect(optionsOf(d).map((o) => o.value)).toEqual(optionsOf(ASSESSMENT_QUESTION_DEFINITIONS[i]).map((o) => o.value));
      expect(d.kind).toBe(ASSESSMENT_QUESTION_DEFINITIONS[i].kind);
    });
    expect(localizedQuestionDefinitions('en')).toBe(ASSESSMENT_QUESTION_DEFINITIONS);
  });
});

// A small seeded random generator, so a failure names the same answers on
// every run.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function randomAnswers(random: () => number): AssessmentAnswers {
  const answers: Record<string, unknown> = { ...createDefaultAssessmentAnswers() };
  for (const d of ASSESSMENT_QUESTION_DEFINITIONS) {
    const values = optionsOf(d).map((o) => o.value);
    // List answers (several choices) by the shape of the default answer.
    if (Array.isArray(answers[d.id])) {
      answers[d.id] = values.filter(() => random() < 0.25).slice(0, 3);
    } else if (values.length > 0) {
      answers[d.id] = random() < 0.1 ? null : values[Math.floor(random() * values.length)];
    } else {
      answers[d.id] = null;
    }
  }
  if (!answers.country) answers.country = 'Egypt';
  return answers as AssessmentAnswers;
}

const PATHS: EvaluablePath[] = [DesiredPath.University, DesiredPath.Ausbildung, DesiredPath.Employment];

describe('rules-engine sentences in Arabic', () => {
  it('every sentence the engines can produce has Arabic', () => {
    const seen = new Set<string>([
      ...Object.values(PATH_NAMES),
      ...Object.values(FIT_LABELS),
      ...Object.values(DOCUMENT_CHECKLISTS).flat(),
      ...GENERAL_DOCUMENT_CHECKLIST,
      ...Object.values(ORIGIN_COUNTRY_DOCUMENT_REQUIREMENTS).flat(),
    ]);
    const random = seeded(20261215);
    for (let i = 0; i < 4000; i++) {
      const answers = randomAnswers(random);
      const verdict = computeVerdict(answers);
      for (const score of verdict.scores) {
        score.factors.forEach((f) => seen.add(f.label));
        const advice = getImprovementAdvice(score);
        if (advice) {
          seen.add(advice.factorLabel);
          seen.add(advice.advice);
        }
      }
      for (const path of PATHS) {
        for (const check of checkEligibility(answers, path) ?? []) {
          seen.add(check.label);
          seen.add(check.explanation);
        }
      }
      getDocumentChecklistItems(null, answers.country || null).forEach((t) => seen.add(t));
    }
    expect([...seen].filter((t) => !ENGINE_TEXT_AR[t])).toEqual([]);
  });

  it('has no Arabic entry for a sentence the engines no longer produce', () => {
    // Keeps ENGINE_TEXT_AR from collecting stale entries when an engine's
    // wording changes. (Fit labels also arrive from the backend's matches.)
    const random = seeded(7);
    const seen = new Set<string>([
      ...Object.values(PATH_NAMES),
      ...Object.values(FIT_LABELS),
      ...Object.values(DOCUMENT_CHECKLISTS).flat(),
      ...GENERAL_DOCUMENT_CHECKLIST,
      ...Object.values(ORIGIN_COUNTRY_DOCUMENT_REQUIREMENTS).flat(),
    ]);
    for (let i = 0; i < 4000; i++) {
      const answers = randomAnswers(random);
      for (const score of computeVerdict(answers).scores) {
        score.factors.forEach((f) => seen.add(f.label));
        const advice = getImprovementAdvice(score);
        if (advice) seen.add(advice.advice);
      }
      for (const path of PATHS) {
        for (const check of checkEligibility(answers, path) ?? []) {
          seen.add(check.label);
          seen.add(check.explanation);
        }
      }
    }
    // The 'language' factor's advice exists in assessment-verdict.ts, but
    // no scorer uses that factor key today; its Arabic stays ready for it.
    seen.add(
      'Improving your German or English level would strengthen this path — either can work, depending on the program.',
    );
    expect(Object.keys(ENGINE_TEXT_AR).filter((t) => !seen.has(t))).toEqual([]);
  });
});

describe('fact cards in Arabic', () => {
  it('every provider and help service has Arabic', () => {
    const missing = [
      ...[...GERMAN_COURSES, ...GERMAN_EXAMS, ...ENGLISH_TESTS]
        .filter((p) => !PROVIDERS_AR[p.name]?.where || !PROVIDERS_AR[p.name]?.what)
        .map((p) => p.name),
      ...RECOGNITION_HELP.filter((h) => !PROVIDERS_AR[h.name]?.what).map((h) => h.name),
    ];
    expect(missing).toEqual([]);
  });

  it('every career-outlook sentence, pay area and group has Arabic', () => {
    const english = new Set<string>([TRAINING_PAY_SOURCE.name, NURSING_PAY_SOURCE.name, QUBE_SOURCE_NAME]);
    for (const outlook of Object.values(CAREER_OUTLOOK)) {
      if (outlook.training) english.add(outlook.training);
      outlook.pay?.forEach((row) => english.add(row.area));
    }
    for (const group of Object.values(OUTLOOK_GROUPS)) {
      english.add(group.name);
      outlookSentence(group)
        .split(/(?<=\.) /)
        .forEach((s) => english.add(s));
    }
    expect([...english].filter((t) => !CAREER_TEXT_AR[t])).toEqual([]);
  });

  it('German names with an English note have an Arabic version, and none is stale', () => {
    const names = [
      ...Object.values(CAREER_OUTLOOK).map((o) => o.germanTitle),
      ...Object.values(REGULATED_FIELDS).map((r) => r.germanName),
    ];
    const withEnglish = names.filter((n) => /\b(also|laboratory|Bachelor)\b/.test(n));
    expect(withEnglish.filter((n) => !GERMAN_NAME_AR[n])).toEqual([]);
    expect(Object.keys(GERMAN_NAME_AR).filter((n) => !names.includes(n))).toEqual([]);
  });

  it('every check date and casual English level has Arabic', () => {
    for (const date of [LANGUAGE_PATH_CHECKED, RECOGNITION_CHECKED, CAREER_OUTLOOK_CHECKED]) {
      expect(CHECKED_AR[date], date).toBeTruthy();
    }
    for (const level of ['beginner', 'intermediate', 'advanced', 'fluent']) {
      expect(LEVEL_WORDS_AR[levelLabel(level)!], level).toBeTruthy();
    }
  });
});

describe('Arabic data wording', () => {
  const allArabic = [
    ...Object.values(QUESTIONS_AR).flatMap((q) => [
      q.label,
      q.prompt,
      q.helpText ?? '',
      q.placeholder ?? '',
      ...Object.values(q.options ?? {}).flatMap((o) => [o.label, o.description ?? '']),
    ]),
    ...Object.values(STEPS_AR).flatMap((s) => [s.title, s.description]),
    ...Object.values(OCCUPATION_FIELDS_AR),
    ...Object.values(OCCUPATION_GROUPS_AR),
    ...Object.values(ENGINE_TEXT_AR),
    ...Object.values(CAREER_TEXT_AR),
    ...Object.values(PROVIDERS_AR).flatMap((p) => [p.where ?? '', p.what]),
  ].filter(Boolean);

  it('is written in Arabic', () => {
    // Brand, exam and German names alone are allowed (e.g. "IELTS Academic").
    const latinOnly = allArabic.filter((t) => !ARABIC.test(t));
    expect(latinOnly.filter((t) => !/^(IELTS|TOEFL|Goethe|telc|ÖSD|[ABC][12]|\+?[ABC]1\+?|[\d+–-]+$)/.test(t))).toEqual([]);
  });

  it('never promises an outcome or says "you qualify"', () => {
    for (const pattern of BANNED) {
      expect(allArabic.filter((t) => pattern.test(t))).toEqual([]);
    }
  });
});
