// D-C interview guide (2026-12-09, docs/research/Interview-Guide-Study.md).
// Every fact comes from a confirmed row of that study. The question list is
// also what G15's interview practice will use. Update the study and
// INTERVIEW_GUIDE_CHECKED together.

export const INTERVIEW_GUIDE_CHECKED = 'December 2026';

export interface Source {
  name: string;
  url: string;
}

export interface InterviewQuestion {
  id: string;
  german: string;
  english: string;
  // A tip from the source, or null.
  tip: string | null;
}

export const SOURCES = {
  baInterview: {
    name: 'Federal Employment Agency, job interviews',
    url: 'https://www.arbeitsagentur.de/bildung/bewerbung/bewerbungsgespraech',
  },
  baTests: {
    name: 'Federal Employment Agency, interviews explained simply',
    url: 'https://www.arbeitsagentur.de/bildung/einfach-erklaert/bewerbungsgespraeche-einfach',
  },
  ihkTips: {
    name: 'IHK Nord Westfalen, interview tips',
    url: 'https://www.ihk.de/nordwestfalen/bildung/koennenlernen/fuer-schueler-und-schuelerinnen/tipps-bewerbungsgespraech-7069568',
  },
  ihkCosts: {
    name: 'IHK Hannover, starting an employment relationship',
    url: 'https://www.ihk.de/hannover/hauptnavigation/recht/arbeitsrecht/arbeitsrecht-fuer-unternehmer2/begruendung-von-arbeitsverhaeltnissen-5184482',
  },
  daad: {
    name: 'DAAD, the application process',
    url: 'https://www.daad.de/en/studying-in-germany/requirements/application-process/',
  },
  stkDarmstadt: {
    name: 'Studienkolleg TU Darmstadt, entrance test',
    url: 'https://www.stk.tu-darmstadt.de/schwerpunktkurse_stk/gkurs_stk/aufnahmeverfahren_gkurs_stk/index.en.jsp',
  },
  stkMarburg: {
    name: 'Studienkolleg Marburg, tests',
    url: 'https://www.uni-marburg.de/de/studienkolleg/fachkurse/tests',
  },
  adsQuestions: {
    name: 'Federal Anti-Discrimination Agency, access to work',
    url: 'https://www.antidiskriminierungsstelle.gov.de/DE/ueber-diskriminierung/lebensbereiche/arbeitsleben/zugang-zum-arbeitsleben/zugang-zum-arbeitsleben-node.html',
  },
  adsHeadscarf: {
    name: 'Federal Anti-Discrimination Agency, headscarf at work',
    url: 'https://www.antidiskriminierungsstelle.gov.de/SharedDocs/faq-listen/DE/kopftuch_am_arbeitsplatz.html',
  },
  adsAdvice: {
    name: 'Federal Anti-Discrimination Agency, advice',
    url: 'https://www.antidiskriminierungsstelle.gov.de/DE/wir-beraten-sie/Beratungsstandards/Beratungsstandards.html',
  },
  agg1: { name: '§ 1 AGG', url: 'https://www.gesetze-im-internet.de/agg/__1.html' },
  agg15: { name: '§ 15 AGG', url: 'https://www.gesetze-im-internet.de/agg/__15.html' },
  sgb296a: { name: '§ 296a SGB III', url: 'https://www.gesetze-im-internet.de/sgb_3/__296a.html' },
} satisfies Record<string, Source>;

// BA meinBERUF: five phases, "orientation only".
export const INTERVIEW_PHASES: { title: string; text: string }[] = [
  { title: 'Greeting', text: 'Say your first and last name.' },
  { title: 'Small talk', text: 'A short, easy conversation before the real questions start.' },
  { title: 'Their questions', text: 'Why this occupation, why this company, what you have done so far.' },
  { title: 'Your questions', text: 'Questions about the training and the company show real interest.' },
  { title: 'Goodbye', text: 'The IHK adds a short look back and what happens next before you say goodbye.' },
];

// IHK Nord Westfalen, word for word in German.
export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'about-you',
    german: 'Erzählen Sie doch einmal etwas über sich.',
    english: 'Tell us a little about yourself.',
    tip: 'Prepare a 2–3 minute self-introduction. Pick out what fits the training (internships, school projects, side jobs, volunteering) rather than repeating your CV.',
  },
  {
    id: 'why-occupation',
    german: 'Warum haben Sie sich für diesen Beruf entschieden?',
    english: 'Why did you choose this occupation?',
    tip: null,
  },
  {
    id: 'why-company',
    german: 'Warum möchten Sie die Ausbildung bei uns machen?',
    english: 'Why do you want to do your training with us?',
    tip: 'Companies look for interest in the occupation and in the company itself.',
  },
  {
    id: 'strengths',
    german: 'Was sind Ihre Stärken?',
    english: 'What are your strengths?',
    tip: null,
  },
  {
    id: 'school',
    german: 'Was macht Ihnen in der Schule besonders Spaß?',
    english: 'What do you particularly enjoy at school?',
    tip: null,
  },
  {
    id: 'experience',
    german: 'Welche Erfahrungen haben Sie bereits gesammelt?',
    english: 'What experience have you gained so far?',
    tip: null,
  },
];

// BA meinBERUF, "Vorstellungsgespräch per Video-Call".
export const VIDEO_CHECKLIST: string[] = [
  'Install and test the video software before the day.',
  'Choose a quiet room and a calm background.',
  'Test your internet connection, headset, webcam and the light.',
  'Dress as you would for an interview in person.',
  'Have your application documents and your own questions ready.',
  'Don’t sit too close to the camera; keep eye contact and sit up straight.',
  'Switch off anything that could distract you.',
];

// ADS examples, quoted as the agency gives them.
export const NOT_ALLOWED_QUESTIONS: { german: string; english: string }[] = [
  { german: 'Sind Sie Muslima?', english: 'Are you a Muslim?' },
  { german: 'Sind Sie schwanger?', english: 'Are you pregnant?' },
  { german: 'Fragen nach der Familienplanung', english: 'Questions about plans to have children' },
  { german: 'Fragen nach dem Gesundheitszustand', english: 'Questions about your health' },
];
