// G4 "Free official help" page (2026-12-09). Every fact here comes from a
// confirmed row of docs/research/Free-Help-and-Scams-Study.md. Services are
// only called free where their own page says so. Update the study and
// FREE_HELP_CHECKED together when anything here changes.

export const FREE_HELP_CHECKED = 'December 2026';

export interface SourcedFact {
  text: string;
  sourceName: string;
  sourceUrl: string;
}

export interface HelpService {
  name: string;
  what: string;
  url: string;
}

// Fees that German law puts on someone other than the applicant.
export const FEE_RULES: SourcedFact[] = [
  {
    text: 'For finding you an Ausbildung place, a placement agency may only charge the employer, never you.',
    sourceName: '§ 296a SGB III',
    sourceUrl: 'https://www.gesetze-im-internet.de/sgb_3/__296a.html',
  },
  {
    text: 'For finding you a job, a placement agency may not ask for money in advance. A fee is only due once you have signed an employment contract through them, and it is capped at €2,000.',
    sourceName: '§ 296 SGB III',
    sourceUrl: 'https://www.gesetze-im-internet.de/sgb_3/__296.html',
  },
  {
    text: 'An Ausbildung contract may not make you pay for your training. A clause that does is void.',
    sourceName: '§ 12 BBiG',
    sourceUrl: 'https://www.gesetze-im-internet.de/bbig_2005/__12.html',
  },
  {
    text: 'The fee for a national visa (for study, Ausbildung or work) is €75, paid at the embassy or its official visa centre.',
    sourceName: 'Federal Foreign Office',
    sourceUrl: 'https://www.auswaertiges-amt.de/en/visa-service/-/215870',
  },
];

export const WARNING_SIGNS: SourcedFact[] = [
  {
    text: 'Someone "guarantees" you a visa, or offers a "special route" around the normal procedure.',
    sourceName: 'deutschland.de',
    sourceUrl: 'https://www.deutschland.de/en/topic/politics/visa-for-germany',
  },
  {
    text: 'Someone sells you an embassy appointment. Agencies that book appointments for money have no access to the booking system, even if they claim to, and the embassy doesn’t work with them.',
    sourceName: 'Federal Foreign Office',
    sourceUrl: 'https://www.auswaertiges-amt.de/de/service/fragenkatalog-node/34-termine-606604',
  },
  {
    text: 'You are pushed to decide quickly ("today only").',
    sourceName: 'deutschland.de',
    sourceUrl: 'https://www.deutschland.de/en/topic/politics/visa-for-germany',
  },
  {
    text: 'You are asked to pay into a private account, by mobile money or in crypto. Official visa fees are only paid at embassies and consulates.',
    sourceName: 'deutschland.de',
    sourceUrl: 'https://www.deutschland.de/en/topic/politics/visa-for-germany',
  },
  {
    text: 'A job ad asks for money to "finish" your work or travel papers. Egypt’s Ministry of Labour warns against exactly these ads.',
    sourceName: 'Egyptian Ministry of Labour (via Cairo Governorate)',
    sourceUrl: 'https://www.cairo.gov.eg/en/news/2026/june/10_june/821e8ce154604d36b9508f78ce6bc334',
  },
];

export const EGYPT_LICENCE_CHECK: SourcedFact = {
  text: 'To check whether an overseas recruitment company in Egypt is licensed, Egypt’s Ministry of Labour says to ask the General Directorate of Overseas Recruitment Companies (former ministry headquarters, Nasr City, Cairo) or the labour directorate in your governorate.',
  sourceName: 'Egyptian Ministry of Labour (via Cairo Governorate)',
  sourceUrl: 'https://www.cairo.gov.eg/en/news/2026/june/10_june/821e8ce154604d36b9508f78ce6bc334',
};

// The German Embassy Cairo's own warning, from its Ausbildung visa leaflet
// (August 2026, read 2026-12-12; the same box is on its other leaflets).
const EMBASSY_LEAFLET =
  'https://kairo.diplo.de/resource/blob/2696788/06a131acd8f3decec65eed258466fa73/260818-aufnahme-einer-ausbildung-oder-ausbildungsplatzsuche-deu-data.pdf';
export const EMBASSY_WARNINGS: SourcedFact[] = [
  {
    text: 'Third parties such as travel agencies, typing offices, advisers and other websites give false information about visas. Relying on it can delay your case and cost you money.',
    sourceName: 'German Embassy Cairo, visa leaflet',
    sourceUrl: EMBASSY_LEAFLET,
  },
  {
    text: 'Be especially suspicious if someone asks for money for information about visas. The embassy’s own information, leaflets and forms are free.',
    sourceName: 'German Embassy Cairo, visa leaflet',
    sourceUrl: EMBASSY_LEAFLET,
  },
  {
    text: 'Forged documents or false statements always lead to a refusal, and can lead to a ban on entering Germany and possibly other Schengen countries.',
    sourceName: 'German Embassy Cairo, visa leaflet',
    sourceUrl: EMBASSY_LEAFLET,
  },
];

export const OFFICIAL_HELP: HelpService[] = [
  {
    name: 'Hotline "Working and Living in Germany" (BAMF and Federal Employment Agency)',
    what: '+49 30 1815-1111, Monday to Thursday 9:00–16:00, Friday 9:00–12:00 (German time). Your normal call charges apply.',
    url: 'https://www.bamf.de/EN/Service/ServiceCenter/ThemenHotlines/ArbeitenUndLeben/arbeitenundleben.html',
  },
  {
    name: 'Egyptian-German Centre for Jobs, Migration and Reintegration (EGC), Cairo',
    what: 'Run by GIZ for the German development ministry, together with Egypt’s Ministry of Emigration. Advises skilled workers who plan to go to Germany.',
    url: 'https://www.deutschland.de/en/topic/business/everyones-a-winner-prepare-for-life-in-germany-advice-centres',
  },
  {
    name: 'DAAD Regional Office Cairo',
    what: 'Counselling and information sessions about studying in Germany, online or in person.',
    url: 'https://www.daad-egypt.org/en/about-us/counselling',
  },
  {
    name: 'German Embassy Cairo',
    what: 'Official visa information. Questions go through the embassy’s online contact form.',
    url: 'https://kairo.diplo.de/eg-ar/2741072-2741072',
  },
];
