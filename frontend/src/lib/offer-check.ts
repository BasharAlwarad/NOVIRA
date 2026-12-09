// G13 "Is this offer real?" check (2026-12-09). Runs only in the browser:
// nothing the user answers or pastes is sent or stored. Every question maps
// to an official warning sign from docs/research/Free-Help-and-Scams-Study.md.
// It never says an offer is real or fake and never names a company: it lists
// which warning signs the user's answers show, and points to official checks.

export type OfferAnswer = 'yes' | 'no' | 'unsure';

export interface OfferQuestion {
  id: string;
  question: string;
  // Which answer shows the warning sign (most are "yes"; finding the
  // employer yourself is a sign when the answer is "no").
  signWhen: 'yes' | 'no';
  // Shown in the result when the sign applies.
  sign: string;
  sourceName: string;
  sourceUrl: string;
}

export const OFFER_QUESTIONS: OfferQuestion[] = [
  {
    id: 'upfront',
    question: 'Did they ask you for money before you signed an employment contract?',
    signWhen: 'yes',
    sign: 'They want money before you have a contract. German law doesn’t allow a job placement agency to take money in advance, and Egypt’s Ministry of Labour warns against ads that ask for money to finish your papers.',
    sourceName: '§ 296 SGB III',
    sourceUrl: 'https://www.gesetze-im-internet.de/sgb_3/__296.html',
  },
  {
    id: 'ausbildung-fee',
    question: 'Is it an Ausbildung, and do they want you to pay for the place or for the training?',
    signWhen: 'yes',
    sign: 'They want you to pay for an Ausbildung place or the training. German law says only the employer may be charged for finding an Ausbildung place, and an Ausbildung contract may not make you pay for your training.',
    sourceName: '§ 296a SGB III',
    sourceUrl: 'https://www.gesetze-im-internet.de/sgb_3/__296a.html',
  },
  {
    id: 'guarantee',
    question: 'Do they "guarantee" you a visa or a job, or offer a "special route" around the normal procedure?',
    signWhen: 'yes',
    sign: 'They promise a guaranteed visa or job, or a special route. The German government lists this as a sign of fraud.',
    sourceName: 'deutschland.de',
    sourceUrl: 'https://www.deutschland.de/en/topic/politics/visa-for-germany',
  },
  {
    id: 'appointment',
    question: 'Are they selling you an embassy or visa appointment?',
    signWhen: 'yes',
    sign: 'They sell embassy appointments. Agencies that book appointments for money have no access to the booking system, and the embassy doesn’t work with them.',
    sourceName: 'Federal Foreign Office',
    sourceUrl: 'https://www.auswaertiges-amt.de/de/service/fragenkatalog-node/34-termine-606604',
  },
  {
    id: 'payment-method',
    question: 'Do they want payment to a private account, by mobile money (for example a mobile wallet) or in crypto?',
    signWhen: 'yes',
    sign: 'They want payment to a private account, by mobile money or in crypto. The German government lists this as a sign of fraud. Official visa fees are only paid at embassies and consulates.',
    sourceName: 'deutschland.de',
    sourceUrl: 'https://www.deutschland.de/en/topic/politics/visa-for-germany',
  },
  {
    id: 'pressure',
    question: 'Are they pushing you to decide or pay quickly ("today only", "last places")?',
    signWhen: 'yes',
    sign: 'They push you to decide quickly. The German government lists time pressure as a sign of fraud.',
    sourceName: 'deutschland.de',
    sourceUrl: 'https://www.deutschland.de/en/topic/politics/visa-for-germany',
  },
  {
    id: 'employer-findable',
    question: 'Can you find the German employer yourself, on its own website, with the same job or Ausbildung place?',
    signWhen: 'no',
    sign: 'You couldn’t find the employer or the offer yourself. A German embassy warns about fake job offers from alleged German employers, so check the employer through its own website before you go further.',
    sourceName: 'German Embassy Mumbai',
    sourceUrl: 'https://india.diplo.de/in-en/ueber-uns/mumbai/beware-of-fraud-1988568',
  },
  {
    id: 'licence',
    question: 'If an agency in Egypt is involved: have you checked its licence with the Ministry of Labour?',
    signWhen: 'no',
    sign: 'The agency’s licence isn’t checked yet. Egypt’s Ministry of Labour says to check it at the General Directorate of Overseas Recruitment Companies (Nasr City, Cairo) or the labour directorate in your governorate.',
    sourceName: 'Egyptian Ministry of Labour (via Cairo Governorate)',
    sourceUrl: 'https://www.cairo.gov.eg/en/news/2026/june/10_june/821e8ce154604d36b9508f78ce6bc334',
  },
];

// The questions whose warning sign applies, in question order. "Not sure"
// never counts as a sign; the result tells the user to find out.
export function signsShown(answers: Readonly<Record<string, OfferAnswer | undefined>>): OfferQuestion[] {
  return OFFER_QUESTIONS.filter((q) => answers[q.id] === q.signWhen);
}

export function unsureQuestions(answers: Readonly<Record<string, OfferAnswer | undefined>>): OfferQuestion[] {
  return OFFER_QUESTIONS.filter((q) => answers[q.id] === 'unsure');
}

// Words in a pasted message that point to a question. Hints only: a match
// means "look at this question", never "this is a scam". English, Arabic
// and German. Latin-script words match whole words only ("fee" must not hit
// "coffee", "termin" not "determine"); Arabic and "100%" match as substrings.
export const OFFER_HINT_WORDS: Readonly<Record<string, readonly string[]>> = {
  upfront: [
    'fee', 'fees', 'deposit', 'upfront', 'up front', 'advance payment', 'processing cost',
    'رسوم', 'دفعة مقدمة', 'مقدما', 'مصاريف',
    'gebühr', 'gebühren', 'vorauszahlung', 'anzahlung',
  ],
  guarantee: [
    'guarantee', 'guaranteed', '100%', 'special route',
    'ضمان', 'مضمون', 'مضمونة',
    'garantiert', 'garantie',
  ],
  appointment: [
    'appointment', 'appointments', 'embassy slot', 'visa slot',
    'موعد', 'حجز موعد',
    'termin', 'termine',
  ],
  'payment-method': [
    'western union', 'moneygram', 'crypto', 'bitcoin', 'usdt', 'vodafone cash', 'mobile wallet',
    'فودافون كاش', 'محفظة', 'بيتكوين', 'كريبتو',
  ],
  pressure: [
    'today only', 'urgent', 'last chance', 'last places', 'limited places',
    'اليوم فقط', 'عاجل', 'آخر فرصة', 'أماكن محدودة',
    'nur heute', 'sofort', 'dringend',
  ],
};

function matchesWord(haystack: string, word: string): boolean {
  if (/^[a-zäöüß ]+$/.test(word)) {
    return new RegExp(`(^|[^a-zäöüß])${word}($|[^a-zäöüß])`).test(haystack);
  }
  return haystack.includes(word);
}

export interface OfferHint {
  questionId: string;
  words: string[];
}

export function hintsForText(text: string): OfferHint[] {
  const haystack = text.toLowerCase();
  if (!haystack.trim()) return [];
  const hints: OfferHint[] = [];
  for (const q of OFFER_QUESTIONS) {
    const words = (OFFER_HINT_WORDS[q.id] ?? []).filter((w) => matchesWord(haystack, w));
    if (words.length > 0) hints.push({ questionId: q.id, words });
  }
  return hints;
}
