// G12 "My plan to Germany" (2026-12-09). Every fact, amount and lead time
// here comes from a confirmed row of docs/research/My-Plan-Study.md, mostly
// the German Embassy Cairo's own pages. Where no official source states a
// lead time, a step says "as early as you can" instead of a made-up number;
// where no official price exists, the cost is left for the user to enter.
// Update the study and MY_PLAN_CHECKED together.

import type { ProfileSnapshot } from '@/lib/contracts/leads';
import type { Lang } from '@/lib/i18n';
import { careerOutlookFor } from '@/lib/career-outlook';
import { regulatedField } from '@/lib/recognition';

export const MY_PLAN_CHECKED = 'December 2026';

export type PlanPath = 'ausbildung' | 'university';

export interface Source {
  name: string;
  url: string;
}

export const SOURCES = {
  ausbildungLeaflet: {
    name: 'German Embassy Cairo, Ausbildung visa leaflet (August 2026)',
    url: 'https://kairo.diplo.de/resource/blob/2696788/06a131acd8f3decec65eed258466fa73/260818-aufnahme-einer-ausbildung-oder-ausbildungsplatzsuche-deu-data.pdf',
  },
  studyPage: {
    name: 'German Embassy Cairo, visas for students (October 2026)',
    url: 'https://kairo.diplo.de/eg-de/service/05-visaeinreise/studium-2806432',
  },
  processing: {
    name: 'German Embassy Cairo, processing times',
    url: 'https://kairo.diplo.de/eg-de/service/05-visaeinreise/22-3aktuellerverfahrensstand',
  },
  legalisation: {
    name: 'German Embassy Cairo, legalisation of documents',
    url: 'https://kairo.diplo.de/eg-de/service/1495790-1495790',
  },
  germanHours: {
    name: 'bpb, integration course',
    url: 'https://www.bpb.de/kurz-knapp/lexika/glossar-migration-integration/570687/integrationskurs/',
  },
  recognition: {
    name: 'Make it in Germany, recognition procedure',
    url: 'https://www.make-it-in-germany.com/de/visum-anerkennung/anerkennung/anerkennungsverfahren',
  },
  uniAssistTime: {
    name: 'uni-assist, deadlines and processing time',
    url: 'https://www.uni-assist.de/en/how-to-apply/plan-your-application/deadlines-processing-time/',
  },
  uniAssistFees: {
    name: 'uni-assist, handling fees',
    url: 'https://www.uni-assist.de/en/how-to-apply/pay-all-fees/handling-fees/',
  },
  studienkolleg: {
    name: 'Goethe-Institut Ägypten, Studienkolleg',
    url: 'https://www.goethe.de/ins/eg/de/m/spr/stu/skb.html',
  },
  residencePermit: {
    name: '§ 45 AufenthV (residence permit fee)',
    url: 'https://www.gesetze-im-internet.de/aufenthv/__45.html',
  },
  deposit: { name: '§ 551 BGB (rent deposit)', url: 'https://www.gesetze-im-internet.de/bgb/__551.html' },
  translatorRate: { name: '§ 11 JVEG (court rate for translators)', url: 'https://www.gesetze-im-internet.de/jveg/__11.html' },
  daadCosts: { name: 'DAAD, living costs', url: 'https://www.daad.de/en/studying-in-germany/living-in-germany/finances/' },
  deutschlandticket: {
    name: 'Federal Government, Deutschlandticket',
    url: 'https://www.bundesregierung.de/breg-de/schwerpunkte/wirksam-regieren/deutschlandticket-2134074',
  },
  baTraining: {
    name: 'Federal Employment Agency, training in Germany',
    url: 'https://www.arbeitsagentur.de/arbeiten-in-deutschland/ausbildung-in-deutschland',
  },
} satisfies Record<string, Source>;

// Amounts from the embassy pages (see the study, §2).
export const VISA_FEE_EUR = 75;
export const LEGALISATION_FEE_EUR = 31;
export const LEGALISATION_TLS_FEE_EUR = 5;
export const RESIDENCE_PERMIT_FEE_EUR = 100;
export const UNI_ASSIST_FIRST_EUR = 75;
export const UNI_ASSIST_FURTHER_EUR = 30;
export const STUDENT_FUNDS_PER_MONTH_EUR = 992;
export const STUDENT_FUNDS_PER_YEAR_EUR = 11904;
export const AUSBILDUNG_PAY_THRESHOLD_EUR = 1048;
export const SCHOOL_BASED_FUNDS_NET_EUR = 959;
export const GERMAN_LESSONS_TO_B1 = 600;
// Visa to look for a training place (Ausbildung leaflet, August 2026, read 2026-12-12).
export const AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR = 1091;
export const AUSBILDUNG_SEARCH_MONTHS = 6;
export const AUSBILDUNG_SEARCH_AGE_BELOW = 35;
// Study: visa to look for a study place (Cairo study page), and DAAD's cost figures.
export const STUDY_SEARCH_FUNDS_PER_MONTH_EUR = 1091;
export const SEMESTER_CONTRIBUTION_MIN_EUR = 70;
export const SEMESTER_CONTRIBUTION_MAX_EUR = 430;
export const STUDENT_LIVING_COSTS_MIN_EUR = 900;
export const STUDENT_LIVING_COSTS_MAX_EUR = 1200;
// Public universities are tuition-free except in Baden-Württemberg (non-EU students) and possibly Bavaria (DAAD).
export const BW_NON_EU_TUITION_PER_SEMESTER_EUR = 1500;
// ZAB statement of comparability for a foreign university degree (Anerkennung in Deutschland).
export const ZAB_EVALUATION_EUR = 208;

// ---- Months -------------------------------------------------------------

// 'YYYY-MM'
export type Month = string;

export function toMonth(year: number, month1: number): Month {
  const d = new Date(Date.UTC(year, month1 - 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function parseMonth(m: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(m);
  if (!match) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year: Number(match[1]), month };
}

export function addMonths(m: Month, delta: number): Month {
  const p = parseMonth(m)!;
  return toMonth(p.year, p.month + delta);
}

export function monthOf(date: Date): Month {
  return toMonth(date.getFullYear(), date.getMonth() + 1);
}

// Arabic: Egyptian month names with Latin digits, like the other Arabic dates.
export function monthLabel(m: Month, lang: Lang = 'en'): string {
  const p = parseMonth(m);
  if (!p) return m;
  return new Date(Date.UTC(p.year, p.month - 1, 1)).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Earliest start months per path: Ausbildung usually starts on 1 August or
// 1 September (we use August, the earlier one); university semesters start
// in October (winter) and April (summer).
const START_MONTHS: Record<PlanPath, number[]> = { ausbildung: [8], university: [4, 10] };

// How far ahead the default start month sits, from the assessment's
// "when do you want to start" answer. This only picks a default the user
// can change; the steps themselves use the official lead times.
const DEFAULT_LEAD_MONTHS: Record<NonNullable<ProfileSnapshot['startTimeline']>, number> = {
  AsSoonAsPossible: 6,
  SixToTwelveMonths: 9,
  MoreThanAYear: 15,
  StillExploring: 12,
};

export function defaultStartMonth(
  path: PlanPath,
  timeline: ProfileSnapshot['startTimeline'],
  today: Date,
): Month {
  const earliest = addMonths(monthOf(today), DEFAULT_LEAD_MONTHS[timeline ?? 'StillExploring']);
  let m = earliest;
  for (let i = 0; i < 24; i++) {
    if (START_MONTHS[path].includes(parseMonth(m)!.month)) return m;
    m = addMonths(m, 1);
  }
  return earliest;
}

// ---- Profile → plan input ------------------------------------------------

export interface PlanInput {
  path: PlanPath;
  startMonth: Month;
  germanLevel: ProfileSnapshot['germanLevel'];
  // Highest education is the school certificate (Thanaweya Amma) only.
  schoolCertificateOnly: boolean;
  occupationField: string | null;
}

export function planPathFrom(desired: ProfileSnapshot['desiredPath']): PlanPath {
  return desired === 'University' ? 'university' : 'ausbildung';
}

const GERMAN_RANK: Record<NonNullable<ProfileSnapshot['germanLevel']>, number> = {
  None: 0,
  A1: 1,
  Beginner: 1,
  A2: 2,
  B1: 3,
  Intermediate: 3,
  B2: 4,
  C1: 5,
  Advanced: 5,
  C1Plus: 6,
  Fluent: 6,
};

export function hasB1(level: ProfileSnapshot['germanLevel']): boolean {
  return level != null && GERMAN_RANK[level] >= GERMAN_RANK.B1;
}

// ---- Steps ---------------------------------------------------------------

export interface PlanStep {
  id: string;
  title: string;
  // Month to start this step; null = no official lead time ("as early as you can").
  startBy: Month | null;
  // Month the step has to be done by, when a rule fixes it.
  doneBy: Month | null;
  // One line, shown to everyone.
  summary: string;
  // Full detail, shown to Bronze and above.
  detail: string[];
  sources: Source[];
}

function germanStep(input: PlanInput, doneBy: Month): PlanStep | null {
  if (hasB1(input.germanLevel)) return null;
  const forWhat =
    input.path === 'ausbildung'
      ? 'The embassy asks for German at B1 level for an Ausbildung visa.'
      : 'A Studienkolleg asks for B1 German; German-taught degrees usually ask for more. Check what each programme asks for.';
  return {
    id: 'german',
    title: 'Reach B1 German and get a certificate',
    startBy: null,
    doneBy,
    summary: forWhat,
    detail: [
      `Germany's integration course plans about ${GERMAN_LESSONS_TO_B1} lessons from the beginning to B1. How long that takes depends on the course and how often you study.`,
      'Certificates the embassy accepts: Goethe-Institut, telc, ÖSD, TestDaF and ELC.',
    ],
    sources: [input.path === 'ausbildung' ? SOURCES.ausbildungLeaflet : SOURCES.studienkolleg, SOURCES.germanHours],
  };
}

function documentsStep(doneBy: Month): PlanStep {
  return {
    id: 'documents',
    title: 'Get your Egyptian documents stamped, translated and legalised',
    startBy: null,
    doneBy,
    summary:
      'Egyptian certificates need a stamp from the Egyptian Ministry of Foreign Affairs, a German translation and legalisation by the German Embassy.',
    detail: [
      'First the Egyptian Ministry of Foreign Affairs stamps the original (the stamp should be less than a year old).',
      'Then a German translation, by a translator the embassy recognises or a sworn translator in Germany.',
      `Then the embassy legalises it: €${LEGALISATION_FEE_EUR} per document, plus €${LEGALISATION_TLS_FEE_EUR} when handed in at TLScontact. Egypt does not use the Apostille.`,
      'The embassy gives no processing time, so start early.',
    ],
    sources: [SOURCES.legalisation],
  };
}

function travelStep(start: Month): PlanStep {
  return {
    id: 'travel',
    title: 'Travel, then get your residence permit',
    startBy: null,
    doneBy: start,
    summary: 'The embassy says to book the flight only after you have the visa.',
    detail: [
      'The embassy says a flight booking is not needed for the visa application, and to book only after the visa is issued.',
      `After arrival, the local foreigners' office issues the residence permit; the fee is €${RESIDENCE_PERMIT_FEE_EUR}.`,
    ],
    sources: [SOURCES.studyPage, SOURCES.residencePermit],
  };
}

export function buildPlan(input: PlanInput): PlanStep[] {
  const start = input.startMonth;
  // Ausbildung leaflet: the visa can be applied for at most 3 months before travel.
  const visaFrom = addMonths(start, -3);

  if (input.path === 'ausbildung') {
    const steps: (PlanStep | null)[] = [
      germanStep(input, visaFrom),
      documentsStep(visaFrom),
      regulatedField(input.occupationField) && !input.schoolCertificateOnly
        ? {
            id: 'recognition',
            title: 'If you already hold a qualification in this field: recognition',
            startBy: addMonths(visaFrom, -4),
            doneBy: visaFrom,
            summary: 'Recognition usually takes 3 to 4 months once your documents are complete.',
            detail: [
              'This is a regulated profession in Germany. A qualification from Egypt needs official recognition to work in it.',
              'The procedure usually takes 3 to 4 months once the documents are complete. If you train in Germany instead, the German qualification needs no recognition.',
            ],
            sources: [SOURCES.recognition],
          }
        : null,
      {
        id: 'training-place',
        title: 'Find a training place and sign the contract',
        startBy: null,
        doneBy: visaFrom,
        summary: 'The visa application needs the signed training contract, with the pay for each year.',
        detail: [
          'The embassy asks for a complete, signed contract with a recognised training company or vocational school, showing the occupation, the length of the training and the pay.',
          `If year-1 pay is below €${AUSBILDUNG_PAY_THRESHOLD_EUR.toLocaleString('en')} gross a month, the difference has to be in a blocked account. For school-based training, €${SCHOOL_BASED_FUNDS_NET_EUR} net a month has to be available.`,
        ],
        sources: [SOURCES.ausbildungLeaflet],
      },
      {
        id: 'visa',
        title: 'Book a TLScontact appointment and apply for the visa',
        startBy: visaFrom,
        doneBy: null,
        summary: 'The embassy accepts the application from 3 months before travel. Processing often takes several weeks to months.',
        detail: [
          'Fill in the VIDEX form online, book the appointment at tlscontact.com and hand in the documents and fingerprints in person.',
          `The visa fee is €${VISA_FEE_EUR}, paid in Egyptian pounds, and is not refunded. TLScontact charges its own service fee.`,
          'Travel health insurance valid in all Schengen countries, with at least €30,000 cover, for 3 months from the start of the visa.',
          'German authorities may have to agree first; the embassy cannot speed this up.',
        ],
        sources: [SOURCES.ausbildungLeaflet, SOURCES.processing],
      },
      travelStep(start),
    ];
    return steps.filter((s): s is PlanStep => s !== null);
  }

  // University. Deadlines vary by university; uni-assist needs 4–6 weeks,
  // so we place the submission 2 months before a typical deadline
  // (15 July for October, 15 January for April; only a search snippet backs
  // these, so the user-facing text says each programme sets its own).
  // October start -> July deadline, April start -> January deadline.
  const deadline = addMonths(start, -3);
  const submitBy = addMonths(deadline, -2);
  const visaBy = addMonths(start, -2);

  const steps: (PlanStep | null)[] = [
    input.schoolCertificateOnly
      ? {
          id: 'studienkolleg',
          title: 'Check whether a Studienkolleg year comes first',
          startBy: null,
          doneBy: null,
          summary:
            'The Thanaweya Amma alone usually does not give direct access to a German university; the usual route is a one-year Studienkolleg.',
          detail: [
            'The Goethe-Institut in Egypt names the Thanaweya Amma as a school certificate without direct university access in Germany.',
            'The Studienkolleg prepares for the Feststellungsprüfung, the exam that opens university access. The Goethe-Institut runs a "Studienkolleg Ägypten" for science and engineering, with B1 German to enter.',
            'Whether this applies to your certificate is decided by uni-assist or the university.',
          ],
          sources: [SOURCES.studienkolleg],
        }
      : null,
    germanStep(input, submitBy),
    documentsStep(submitBy),
    {
      id: 'apply',
      title: 'Apply to universities (often through uni-assist)',
      startBy: submitBy,
      doneBy: deadline,
      summary: `Deadlines vary by university. uni-assist takes 4 to 6 weeks to check an application, so submit well before the deadline.`,
      detail: [
        'Each programme sets its own deadline. Check it on the programme page. The month shown here is a planning estimate worked back from your start month, not a deadline.',
        'uni-assist usually needs 4 to 6 weeks (4 to 5 for Africa and the Middle East).',
        `uni-assist charges €${UNI_ASSIST_FIRST_EUR} for the first programme in a semester and €${UNI_ASSIST_FURTHER_EUR} for each further one. Some universities pay this for you.`,
      ],
      sources: [SOURCES.uniAssistTime, SOURCES.uniAssistFees],
    },
    {
      id: 'blocked-account',
      title: 'Open a blocked account',
      startBy: null,
      doneBy: visaBy,
      summary: `The embassy asks students to show €${STUDENT_FUNDS_PER_MONTH_EUR} a month, €${STUDENT_FUNDS_PER_YEAR_EUR.toLocaleString('en')} for the first year.`,
      detail: [
        `Students must have at least €${STUDENT_FUNDS_PER_MONTH_EUR} a month; at the application that means €${STUDENT_FUNDS_PER_YEAR_EUR.toLocaleString('en')} for one year.`,
        'A blocked account is one way; a formal obligation letter from someone in Germany or a scholarship are others.',
        'Open it in time: the embassy only accepts the official opening confirmation that shows the total paid in and the monthly amount.',
      ],
      sources: [SOURCES.studyPage],
    },
    {
      id: 'visa',
      title: 'Apply for the student visa',
      startBy: null,
      doneBy: visaBy,
      summary: 'Apply as soon as you have the admission letter. The embassy says to allow at least eight weeks.',
      detail: [
        'Fill in the VIDEX form online and book the appointment at TLScontact.',
        `The visa fee is €${VISA_FEE_EUR}, paid in Egyptian pounds.`,
        'If you travel before enrolling, you need private "incoming" health insurance until enrolment; usually three months is enough.',
        'German authorities usually have to agree, so allow at least eight weeks.',
      ],
      sources: [SOURCES.studyPage],
    },
    travelStep(start),
  ];
  return steps.filter((s): s is PlanStep => s !== null);
}

// A step whose start or due month is already behind us.
export function isPast(step: PlanStep, today: Date): boolean {
  const ref = step.startBy ?? step.doneBy;
  return ref != null && ref < monthOf(today);
}

// ---- Costs ---------------------------------------------------------------

export interface FixedCost {
  id: string;
  label: string;
  min: number;
  max: number;
  source: Source;
}

export interface EnteredCost {
  id: string;
  label: string;
  hint: string;
  source: Source | null;
}

export interface CostCounts {
  documents: number;
  universityApplications: number;
}

export function fixedCosts(path: PlanPath, counts: CostCounts): FixedCost[] {
  const docs = Math.max(0, Math.floor(counts.documents));
  const lines: FixedCost[] = [
    { id: 'visa', label: 'Visa fee', min: VISA_FEE_EUR, max: VISA_FEE_EUR, source: SOURCES.studyPage },
    {
      id: 'legalisation',
      label: `Embassy legalisation, ${docs} document${docs === 1 ? '' : 's'} (€${LEGALISATION_FEE_EUR} + €${LEGALISATION_TLS_FEE_EUR} each)`,
      min: docs * (LEGALISATION_FEE_EUR + LEGALISATION_TLS_FEE_EUR),
      max: docs * (LEGALISATION_FEE_EUR + LEGALISATION_TLS_FEE_EUR),
      source: SOURCES.legalisation,
    },
    {
      id: 'residence-permit',
      label: 'Residence permit after arrival',
      min: RESIDENCE_PERMIT_FEE_EUR,
      max: RESIDENCE_PERMIT_FEE_EUR,
      source: SOURCES.residencePermit,
    },
  ];
  if (path === 'university') {
    const apps = Math.max(0, Math.floor(counts.universityApplications));
    const uniAssist = apps === 0 ? 0 : UNI_ASSIST_FIRST_EUR + (apps - 1) * UNI_ASSIST_FURTHER_EUR;
    lines.push(
      {
        id: 'uni-assist',
        label: `uni-assist, ${apps} programme${apps === 1 ? '' : 's'} in one semester`,
        min: uniAssist,
        max: uniAssist,
        source: SOURCES.uniAssistFees,
      },
      {
        id: 'semester',
        label: 'First semester contribution',
        min: SEMESTER_CONTRIBUTION_MIN_EUR,
        max: SEMESTER_CONTRIBUTION_MAX_EUR,
        source: SOURCES.daadCosts,
      },
    );
  }
  return lines;
}

// Costs with no official price: the user types what they were quoted.
export function enteredCosts(path: PlanPath, occupationField: string | null): EnteredCost[] {
  const lines: EnteredCost[] = [
    { id: 'course', label: 'German course(s)', hint: 'Ask the school for its current price', source: null },
    { id: 'exam', label: 'German exam', hint: 'Ask the exam centre for its current fee', source: null },
    { id: 'mfa', label: 'Egyptian Ministry of Foreign Affairs stamps', hint: 'No official price found', source: null },
    {
      id: 'translation',
      label: 'Translations',
      hint: 'Translators set their own price; the German court rate (€1.95 per 55 characters) is only a reference',
      source: SOURCES.translatorRate,
    },
    { id: 'tls', label: 'TLScontact service fee', hint: 'Shown when you book', source: null },
    { id: 'insurance', label: 'Health insurance for the visa', hint: 'Ask the insurer', source: null },
    { id: 'flight', label: 'Flight to Germany', hint: 'About €120–250 one-way in recent price checks (not official)', source: null },
    {
      id: 'rent',
      label: 'First month’s rent and deposit',
      hint: 'A deposit can be at most 3 months’ rent without heating and service charges',
      source: SOURCES.deposit,
    },
  ];
  if (path === 'ausbildung' && regulatedField(occupationField)) {
    lines.push({
      id: 'recognition',
      label: 'Recognition fee (only if you already hold a qualification)',
      hint: 'Varies by profession and state; a grant can cover part of it',
      source: SOURCES.recognition,
    });
  }
  return lines;
}

export function totalRange(fixed: FixedCost[], entered: Record<string, number | null>): { min: number; max: number } {
  const extra = Object.values(entered).reduce<number>((sum, v) => sum + (v != null && v > 0 ? v : 0), 0);
  return {
    min: fixed.reduce((s, c) => s + c.min, 0) + extra,
    max: fixed.reduce((s, c) => s + c.max, 0) + extra,
  };
}

// Average year-1 training pay for the field (G11), the lowest when BIBB
// lists several areas. Null when G11 has no confirmed figure.
export function yearOnePay(occupationField: string | null): number | null {
  const pay = careerOutlookFor(occupationField)?.pay;
  if (!pay || pay.length === 0) return null;
  return Math.min(...pay.map((p) => p.perYear[0]));
}

// ---- Calendar file (Bronze reminders) -------------------------------------

function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

// One all-day event on the 1st of each dated step's month. Generated in the
// browser; nothing is stored on the server. The steps come in the page's
// language (localizePlan), and so do the two event prefixes.
const ICS_WHAT: Record<Lang, { start: string; doneBy: string }> = {
  en: { start: 'Start', doneBy: 'Done by now' },
  ar: { start: 'ابدأ', doneBy: 'آخر موعد للانتهاء' },
};

export function planToIcs(steps: PlanStep[], now: Date, lang: Lang = 'en'): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = steps.flatMap((step) => {
    const month = step.startBy ?? step.doneBy;
    if (!month) return [];
    const p = parseMonth(month)!;
    const ym = `${p.year}${String(p.month).padStart(2, '0')}`;
    const day = `${ym}01`;
    const next = `${ym}02`;
    const what = step.startBy ? ICS_WHAT[lang].start : ICS_WHAT[lang].doneBy;
    return [
      'BEGIN:VEVENT',
      `UID:novira-plan-${step.id}-${day}@novira`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${icsEscape(`${what}: ${step.title}`)}`,
      `DESCRIPTION:${icsEscape([step.summary, ...step.sources.map((s) => s.url)].join('\n'))}`,
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NOVIRA//My plan//EN', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
