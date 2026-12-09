// G11 career outlook (2026-12-09). Every figure comes from a confirmed row of
// docs/research/Career-Outlook-Study.md. Unknown values stay null and the
// card hides that block: nothing here is estimated. Update the study and
// CAREER_OUTLOOK_CHECKED together, once a year (new BIBB pay data each
// spring, a new QuBe wave every two years).
//
// Left out on purpose: medical-technician (the slug covers both the
// regulated Medizinische Technologin and the Medizinische Fachangestellte,
// whose figures differ), and every field outside G1's sync list.

export const CAREER_OUTLOOK_CHECKED = 'December 2026';

export const TRAINING_PAY_SOURCE = {
  name: 'BIBB, collectively agreed training pay 2025',
  url: 'https://www.bibb.de/dokumente/xls/2025_Dav-Gesamt%c3%bcbersicht_Ausbildungsverg%c3%bctungen_Bundesgebiet.xlsx',
};
export const NURSING_PAY_SOURCE = {
  name: 'BIBB nursing factsheet (Destatis 2025 average)',
  url: 'https://www.bibb.de/dokumente/pdf/AB26_BIBB_Factsheet_Ausbildungsverguetung_Pflege_2027.pdf',
};
export const QUBE_SOURCE_NAME = 'BIBB/IAB QuBe projection, 8th wave (2024)';
export const BERUFENET_URL = (id: number) => `https://web.arbeitsagentur.de/berufenet/beruf/${id}`;

export interface TrainingPay {
  // Where the collective agreements come from; several rows when BIBB
  // lists the occupation under more than one area.
  area: 'Industry and trade' | 'Skilled crafts' | 'Public service' | 'Medical practices' | 'Nursing (all employers)';
  // € gross per month, training year 1, 2, 3 (and 4 for 3.5-year trainings).
  perYear: number[];
}

export interface OutlookGroup {
  name: string;
  dossierUrl: string;
  // Employers' search time for a skilled vacancy in 2023 vs all jobs.
  hiring2023: 'above' | 'below';
  // Search for skilled workers by 2040 compared with 2023.
  search2040: 'harder' | 'same';
}

const DOSSIER = 'https://www.bibb.de/dokumente/pdf/BHG-Dossier_BP_W8_';

export const OUTLOOK_GROUPS = {
  metal: { name: 'Metal production and processing', dossierUrl: `${DOSSIER}7_Metallerzeugung%20und%20-bearbeitung,%20Metallbauberufe.pdf`, hiring2023: 'above', search2040: 'harder' },
  machines: { name: 'Machinery and vehicle technology', dossierUrl: `${DOSSIER}8_Maschinen-%20und%20Fahrzeugtechnikberufe.pdf`, hiring2023: 'above', search2040: 'same' },
  electro: { name: 'Mechatronics, energy and electrical occupations', dossierUrl: `${DOSSIER}9_Mechatronik-,%20Energie-%20und%20Elektroberufe.pdf`, hiring2023: 'above', search2040: 'harder' },
  food: { name: 'Food production and cooking', dossierUrl: `${DOSSIER}12_Lebensmittelherstellung%20und%20-verarbeitung.pdf`, hiring2023: 'above', search2040: 'same' },
  construction: { name: 'Construction planning, architecture and surveying', dossierUrl: `${DOSSIER}13_Bauplanungs-,%20Architektur-%20und%20Vermessungsberufe.pdf`, hiring2023: 'above', search2040: 'harder' },
  building: { name: 'Building services and supply technology', dossierUrl: `${DOSSIER}16_Geb%c3%a4ude-%20und%20versorgungstechnische%20Berufe.pdf`, hiring2023: 'above', search2040: 'same' },
  it: { name: 'IT and communication technology', dossierUrl: `${DOSSIER}19_Informatik-,%20Informations-%20und%20Kommunikationstechnologieberufe.pdf`, hiring2023: 'above', search2040: 'harder' },
  logistics: { name: 'Transport and logistics (without driving)', dossierUrl: `${DOSSIER}20_Verkehrs-%20und%20Logistikberufe%20(au%c3%9fer%20Fahrzeugf%c3%bchrung).pdf`, hiring2023: 'below', search2040: 'harder' },
  driving: { name: 'Vehicle drivers', dossierUrl: `${DOSSIER}21_F%c3%bchrer_innen%20von%20Fahrzeug-%20und%20Transportger%c3%a4ten.pdf`, hiring2023: 'below', search2040: 'same' },
  sales: { name: 'Sales occupations', dossierUrl: `${DOSSIER}25_Verkaufsberufe.pdf`, hiring2023: 'below', search2040: 'same' },
  hospitality: { name: 'Tourism, hotel and restaurant occupations', dossierUrl: `${DOSSIER}26_Tourismus-,%20Hotel-%20und%20Gastst%c3%a4ttenberufe.pdf`, hiring2023: 'below', search2040: 'same' },
  office: { name: 'Business management and organisation', dossierUrl: `${DOSSIER}27_Berufe%20in%20Unternehmensf%c3%bchrung%20und%20-organisation.pdf`, hiring2023: 'below', search2040: 'same' },
  medical: { name: 'Medical health occupations', dossierUrl: `${DOSSIER}30_Medizinische%20Gesundheitsberufe.pdf`, hiring2023: 'above', search2040: 'same' },
  care: { name: 'Non-medical health occupations, incl. elderly care', dossierUrl: `${DOSSIER}31_Nichtmedizinische%20Gesundheits-,%20K%c3%b6rperpflege-%20und%20Wellnessberufe,%20Medizintechnik.pdf`, hiring2023: 'above', search2040: 'harder' },
} satisfies Record<string, OutlookGroup>;

export interface CareerOutlook {
  germanTitle: string;
  // Training length and form, as a short sentence; null when unconfirmed.
  training: string | null;
  pay: TrainingPay[] | null;
  outlook: OutlookGroup;
  berufenetId: number | null;
  // Filled in by hand once a year from the BA Entgeltatlas / Engpassanalyse
  // (study recommendation 2); null until then, and the card hides them.
  medianSalaryEur: number | null;
  shortage: 'shortage' | 'watch' | 'none' | null;
}

const DUAL_35 = '3.5 years, dual: paid training at a company plus vocational school';
const DUAL_3 = '3 years, dual: paid training at a company plus vocational school';
const FI_PAY: TrainingPay[] = [{ area: 'Industry and trade', perYear: [1211, 1279, 1356] }];

function entry(e: Omit<CareerOutlook, 'medianSalaryEur' | 'shortage'>): CareerOutlook {
  return { ...e, medianSalaryEur: null, shortage: null };
}

export const CAREER_OUTLOOK: Readonly<Record<string, CareerOutlook>> = {
  nursing: entry({
    germanTitle: 'Pflegefachmann / Pflegefachfrau',
    training: '3 years full-time: paid training with a hospital or care provider plus nursing school',
    pay: [{ area: 'Nursing (all employers)', perYear: [1424, 1510, 1618] }],
    outlook: OUTLOOK_GROUPS.medical,
    berufenetId: 132173,
  }),
  'elderly-care': entry({
    germanTitle: 'Altenpflegehelfer/in (Pflegefachassistenz)',
    training: 'State-regulated today; being replaced by the nationwide 18-month Pflegefachassistenz training',
    pay: null,
    outlook: OUTLOOK_GROUPS.care,
    berufenetId: 9063,
  }),
  electrician: entry({
    germanTitle: 'Elektroniker/in für Energie- und Gebäudetechnik',
    training: DUAL_35,
    pay: [{ area: 'Skilled crafts', perYear: [979, 1050, 1125, 1201] }],
    outlook: OUTLOOK_GROUPS.electro,
    berufenetId: 15636,
  }),
  'electronics-technician': entry({
    germanTitle: 'Elektroniker/in für Betriebstechnik',
    training: DUAL_35,
    pay: [{ area: 'Industry and trade', perYear: [1227, 1310, 1401, 1498] }],
    outlook: OUTLOOK_GROUPS.electro,
    berufenetId: 15623,
  }),
  'mechatronics-technician': entry({
    germanTitle: 'Mechatroniker/in',
    training: DUAL_35,
    pay: [{ area: 'Industry and trade', perYear: [1224, 1297, 1387, 1472] }],
    outlook: OUTLOOK_GROUPS.electro,
    berufenetId: 2868,
  }),
  'automotive-mechatronics': entry({
    germanTitle: 'Kraftfahrzeugmechatroniker/in',
    training: DUAL_35,
    pay: [
      { area: 'Skilled crafts', perYear: [1090, 1148, 1222, 1285] },
      { area: 'Industry and trade', perYear: [1202, 1276, 1384, 1463] },
    ],
    outlook: OUTLOOK_GROUPS.machines,
    berufenetId: 27297,
  }),
  'industrial-mechanic': entry({
    germanTitle: 'Industriemechaniker/in',
    training: DUAL_35,
    pay: [{ area: 'Industry and trade', perYear: [1221, 1287, 1375, 1452] }],
    outlook: OUTLOOK_GROUPS.machines,
    berufenetId: 29055,
  }),
  'toolmaking-precision-mechanic': entry({
    germanTitle: 'Zerspanungsmechaniker/in',
    training: DUAL_35,
    pay: [{ area: 'Industry and trade', perYear: [1224, 1284, 1371, 1447] }],
    outlook: OUTLOOK_GROUPS.metal,
    berufenetId: 29053,
  }),
  'plumbing-heating': entry({
    germanTitle: 'Anlagenmechaniker/in für Sanitär-, Heizungs- und Klimatechnik',
    training: DUAL_35,
    pay: [{ area: 'Skilled crafts', perYear: [927, 986, 1071, 1140] }],
    outlook: OUTLOOK_GROUPS.building,
    berufenetId: 15164,
  }),
  'hvac-refrigeration': entry({
    germanTitle: 'Mechatroniker/in für Kältetechnik',
    training: DUAL_35,
    pay: [{ area: 'Skilled crafts', perYear: [933, 985, 1080, 1156] }],
    outlook: OUTLOOK_GROUPS.building,
    berufenetId: 35283,
  }),
  'hotel-management': entry({
    germanTitle: 'Hotelfachmann / Hotelfachfrau',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1112, 1231, 1347] }],
    outlook: OUTLOOK_GROUPS.hospitality,
    berufenetId: 10009,
  }),
  'culinary-arts': entry({
    germanTitle: 'Koch / Köchin',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1120, 1233, 1346] }],
    outlook: OUTLOOK_GROUPS.food,
    berufenetId: 3726,
  }),
  'restaurant-food-service': entry({
    germanTitle: 'Fachmann/-frau für Restaurants und Veranstaltungsgastronomie',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1099, 1220, 1332] }],
    outlook: OUTLOOK_GROUPS.hospitality,
    berufenetId: 136125,
  }),
  'software-development': entry({
    germanTitle: 'Fachinformatiker/in – Anwendungsentwicklung',
    training: DUAL_3,
    pay: FI_PAY,
    outlook: OUTLOOK_GROUPS.it,
    berufenetId: 7856,
  }),
  'it-support-networking': entry({
    germanTitle: 'Fachinformatiker/in – Systemintegration',
    training: DUAL_3,
    pay: FI_PAY,
    outlook: OUTLOOK_GROUPS.it,
    berufenetId: 7847,
  }),
  'data-cybersecurity': entry({
    germanTitle: 'Fachinformatiker/in – Daten- und Prozessanalyse',
    training: DUAL_3,
    pay: FI_PAY,
    outlook: OUTLOOK_GROUPS.it,
    berufenetId: 133556,
  }),
  'warehouse-supply-chain': entry({
    germanTitle: 'Fachkraft für Lagerlogistik',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1171, 1247, 1330] }],
    outlook: OUTLOOK_GROUPS.logistics,
    berufenetId: 27448,
  }),
  'office-administration': entry({
    germanTitle: 'Kaufmann/-frau für Büromanagement',
    training: DUAL_3,
    pay: [
      { area: 'Industry and trade', perYear: [1161, 1245, 1342] },
      { area: 'Skilled crafts', perYear: [1017, 1108, 1238] },
      { area: 'Public service', perYear: [1270, 1321, 1371] },
    ],
    outlook: OUTLOOK_GROUPS.office,
    berufenetId: 123266,
  }),
  'industrial-clerk': entry({
    germanTitle: 'Industriekaufmann / Industriekauffrau',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1195, 1267, 1362] }],
    outlook: OUTLOOK_GROUPS.office,
    berufenetId: 7965,
  }),
  'retail-sales': entry({
    germanTitle: 'Kaufmann/-frau im Einzelhandel',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1087, 1195, 1328] }],
    outlook: OUTLOOK_GROUPS.sales,
    berufenetId: 6580,
  }),
  'commercial-driving': entry({
    germanTitle: 'Berufskraftfahrer/in',
    training: DUAL_3,
    pay: [{ area: 'Industry and trade', perYear: [1114, 1200, 1290] }],
    outlook: OUTLOOK_GROUPS.driving,
    berufenetId: 13794,
  }),
  'electrical-engineering': entry({
    germanTitle: 'Elektrotechnik (Bachelor, also as dual study)',
    training: null,
    pay: null,
    outlook: OUTLOOK_GROUPS.electro,
    berufenetId: null,
  }),
  'mechanical-engineering': entry({
    germanTitle: 'Maschinenbau (Bachelor, also as dual study)',
    training: null,
    pay: null,
    outlook: OUTLOOK_GROUPS.machines,
    berufenetId: null,
  }),
  'civil-engineering': entry({
    germanTitle: 'Bauingenieurwesen (Bachelor, also as dual study)',
    training: null,
    pay: null,
    outlook: OUTLOOK_GROUPS.construction,
    berufenetId: null,
  }),
};

export function careerOutlookFor(occupationField: string | null | undefined): CareerOutlook | null {
  if (!occupationField) return null;
  return CAREER_OUTLOOK[occupationField] ?? null;
}

// One sentence per QuBe group, group-level and conditional by design.
export function outlookSentence(group: OutlookGroup): string {
  const hiring =
    group.hiring2023 === 'above'
      ? 'In 2023, employers in this occupation group needed longer than average to fill a skilled job.'
      : 'In 2023, employers in this occupation group filled skilled jobs faster than average.';
  const future =
    group.search2040 === 'harder'
      ? 'If current trends continue, the official projection expects finding skilled workers here to get harder by 2040.'
      : 'If current trends continue, the official projection expects this to stay about the same until 2040.';
  return `${hiring} ${future}`;
}
