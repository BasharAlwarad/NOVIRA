// G3 recognition step (2026-12-09). Every fact here comes from a confirmed
// row of docs/research/Recognition-Study.md. Only the 11 health professions
// on the federal health ministry's list are included; state-regulated and
// partly regulated fields (teaching, childcare, engineering titles, Handwerk)
// are left out until checked per field. Update the study and
// RECOGNITION_CHECKED together when anything here changes.

export const RECOGNITION_CHECKED = 'December 2026';

export interface RegulatedField {
  // The German profession name, as on the BMG list.
  germanName: string;
  // Nursing professions under the Pflegeberufegesetz: extra confirmed facts
  // (§ 40 PflBG exam-or-course choice, B2, the 3-year Ausbildung).
  nursing: boolean;
}

// Source: https://www.bundesgesundheitsministerium.de/themen/gesundheitswesen/gesundheitsberufe/gesundheitsberufe-allgemein
export const REGULATED_FIELDS: Readonly<Record<string, RegulatedField>> = {
  nursing: { germanName: 'Pflegefachfrau / Pflegefachmann', nursing: true },
  'elderly-care': { germanName: 'Altenpflegerin / Altenpfleger', nursing: true },
  'pediatric-nursing': {
    germanName: 'Gesundheits- und Kinderkrankenpflegerin / Gesundheits- und Kinderkrankenpfleger',
    nursing: true,
  },
  midwifery: { germanName: 'Hebamme', nursing: false },
  physiotherapy: { germanName: 'Physiotherapeutin / Physiotherapeut', nursing: false },
  'occupational-therapy': { germanName: 'Ergotherapeutin / Ergotherapeut', nursing: false },
  'speech-therapy': { germanName: 'Logopädin / Logopäde', nursing: false },
  'massage-therapy': {
    germanName: 'Masseurin und medizinische Bademeisterin / Masseur und medizinischer Bademeister',
    nursing: false,
  },
  'medical-technician': {
    germanName: 'Medizinische Technologin / Medizinischer Technologe (laboratory, radiology, diagnostics)',
    nursing: false,
  },
  'pharmacy-technician': {
    germanName: 'Pharmazeutisch-technische Assistentin / Pharmazeutisch-technischer Assistent (PTA)',
    nursing: false,
  },
  paramedic: { germanName: 'Notfallsanitäterin / Notfallsanitäter', nursing: false },
};

export function regulatedField(field: string | null | undefined): RegulatedField | null {
  if (!field) return null;
  return REGULATED_FIELDS[field] ?? null;
}

export interface RecognitionLink {
  name: string;
  what: string;
  url: string;
}

export const RECOGNITION_HELP: RecognitionLink[] = [
  {
    name: 'ProRecognition (AHK Egypt)',
    what: 'Free consultations for people with Egyptian qualifications who want to work in Germany, by appointment',
    url: 'https://aegypten.ahk.de/en/services/recognition-of-foreign-qualifications-in-germany',
  },
  {
    name: 'ZSBA (Federal Employment Agency)',
    what: 'Advice for skilled workers abroad: choosing the matching profession and state, and checking your documents',
    url: 'https://www.anerkennung-in-deutschland.de/html/de/pro/zsba.php',
  },
  {
    name: 'Anerkennung in Deutschland',
    what: 'The official recognition portal: how the procedure works, time and costs',
    url: 'https://www.anerkennung-in-deutschland.de/html/de/service/faq.php',
  },
];

export const RECOGNITION_SOURCES = {
  regulatedList: 'https://www.bundesgesundheitsministerium.de/themen/gesundheitswesen/gesundheitsberufe/gesundheitsberufe-allgemein',
  whenNeeded: 'https://www.anerkennung-in-deutschland.de/html/de/ag/berufliche-anerkennung.php',
  faq: 'https://www.anerkennung-in-deutschland.de/html/de/service/faq.php',
  hotline: 'https://www.anerkennung-in-deutschland.de/html/de/hotline.php',
  nursingAusbildung: 'https://www.gesetze-im-internet.de/pflbg/__6.html',
  zab: 'https://www.anerkennung-in-deutschland.de/html/de/pro/bewertung-hochschulabschluesse.php',
  procedure: 'https://www.anerkennung-in-deutschland.de/html/de/pro/anerkennungsverfahren.php',
  residencePermit: 'https://www.gesetze-im-internet.de/aufenthg_2004/__16d.html',
  nursingMeasures: 'https://www.gesetze-im-internet.de/pflbg/__40.html',
  nursingGerman:
    'https://rp.baden-wuerttemberg.de/en/themen/bildung/ausbildung/seiten/faq-pflege-gesundheitsfachberufe/sprachkenntnisse/',
};
