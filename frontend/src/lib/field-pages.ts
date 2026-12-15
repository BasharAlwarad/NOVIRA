// Public field pages (MVP plan §1.6 item 4, order from
// docs/research/SEO-Keyword-Study.md §2: nursing first). Each page is built
// from the career outlook (career-outlook.ts) plus the field's own sourced
// facts below. A new field is a new entry here, not a new page file.
import type { SourcedFact } from '@/lib/free-help';
import type { GuideLink } from '@/lib/guides';
import { SOURCES } from '@/lib/my-plan';
import { RECOGNITION_SOURCES } from '@/lib/recognition';

export const FIELD_PAGES_CHECKED = 'December 2026';

// The German Embassy Cairo's sheet for the nurse recognition visa (§ 16d
// AufenthG), read in full 2026-12-15. Its header says "Stand: März 2022",
// but the file is from February 2025 and its blocked-account amount is the
// 2025 one, so it is cited without a date.
const NURSE_SHEET = {
  name: 'German Embassy Cairo, information sheet for nurses (§ 16d visa)',
  url: 'https://kairo.diplo.de/resource/blob/2573736/144eb85c102c520539e7884aa0aa221b/250205-merkblatt-pflegekraefte-data.pdf',
};
export const NURSE_RECOGNITION_BLOCKED_ACCOUNT_EUR = 1091;
export const NURSE_VISA_FEE_EUR = 75;

const fact = (text: string, source: { name: string; url: string }): SourcedFact => ({
  text,
  sourceName: source.name,
  sourceUrl: source.url,
});

export interface FieldRoute {
  id: string;
  title: string;
  facts: SourcedFact[];
}

export interface FieldPage {
  // URL segment and occupation field slug (the frontend's field list).
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  // Short line for the home page and footer lists.
  summary: string;
  intro: string;
  // Noun for the live count: "N <countNoun> on NOVIRA".
  countNoun: { one: string; many: string };
  routes: FieldRoute[];
  // Guides worth reading next, by path.
  related: string[];
}

export const FIELD_PAGES: FieldPage[] = [
  {
    slug: 'nursing',
    title: 'Nursing in Germany from Egypt',
    metaTitle: 'Nursing in Germany from Egypt: Ausbildung or recognition',
    description:
      'Two ways into nursing in Germany from Egypt: the paid 3-year nursing Ausbildung, or recognition of an Egyptian nursing qualification with the § 16d visa. German level, training pay, outlook and what the German Embassy in Cairo asks for, with official sources.',
    summary: 'The paid nursing Ausbildung or recognition of an Egyptian nursing qualification: German level, pay, outlook and what the embassy asks for.',
    intro:
      'There are two ways into nursing in Germany: train as a nurse there, or have a nursing qualification from Egypt recognised. This page sets out what official sources say about each.',
    countNoun: { one: 'nursing listing', many: 'nursing listings' },
    routes: [
      {
        id: 'training',
        title: 'Train as a nurse in Germany (Ausbildung)',
        facts: [
          fact(
            'The nursing Ausbildung (Pflegefachfrau / Pflegefachmann) takes 3 years full-time: paid training with a hospital or care provider plus nursing school.',
            { name: '§ 6 PflBG', url: RECOGNITION_SOURCES.nursingAusbildung }
          ),
          fact(
            'For the visa to start an Ausbildung, the German Embassy in Cairo asks for German at B1, with a certificate it accepts.',
            SOURCES.ausbildungLeaflet
          ),
        ],
      },
      {
        id: 'recognition',
        title: 'Already a nurse in Egypt (recognition)',
        facts: [
          fact(
            'You apply for recognition to the responsible state authority in Germany, and you can do this yourself from abroad. It usually takes several months.',
            NURSE_SHEET
          ),
          fact(
            'The decision either confirms full recognition or lists what is missing and the measure needed: an adaptation course (Anpassungslehrgang) or a knowledge exam (Kenntnisprüfung).',
            NURSE_SHEET
          ),
          fact(
            'With partial recognition, the § 16d visa lets you complete these measures in Germany. They must be finished within 18 months, and work is allowed only alongside them.',
            NURSE_SHEET
          ),
          fact(
            'For this visa the embassy asks for German at B2 or higher from an ALTE-certified exam provider (for example Goethe-Institut, telc, ÖSD, TestDaF or ECL). The certificate must be no older than 12 months when you apply.',
            NURSE_SHEET
          ),
          fact(
            `To show how the stay is paid for, the embassy accepts an employment contract that releases you on full pay for the training, a formal obligation (Verpflichtungserklärung) from someone living in Germany, or a blocked account with at least €${NURSE_RECOGNITION_BLOCKED_ACCOUNT_EUR.toLocaleString('en')} a month.`,
            NURSE_SHEET
          ),
          fact(
            `The visa needs the approval of the Federal Employment Agency or the local foreigners' authority. Processing takes about 3 months, sometimes longer. The visa fee is €${NURSE_VISA_FEE_EUR}, plus TLScontact's service fee.`,
            NURSE_SHEET
          ),
          fact(
            'All the embassy’s documents, leaflets and forms are free, and you don’t need a typing office.',
            NURSE_SHEET
          ),
        ],
      },
    ],
    related: ['/guides/recognition', '/guides/german-level', '/guides/ausbildung-from-egypt'],
  },
];

export function fieldPage(slug: string | null | undefined): FieldPage | null {
  if (!slug) return null;
  return FIELD_PAGES.find((p) => p.slug === slug) ?? null;
}

export const fieldPagePath = (slug: string) => `/fields/${slug}`;

// For the home page, the footer and the sitemap.
export const FIELD_PAGE_LINKS: GuideLink[] = FIELD_PAGES.map((p) => ({
  path: fieldPagePath(p.slug),
  title: p.title,
  summary: p.summary,
}));

export interface FieldCounts {
  ausbildungCount: number;
  universityCount: number;
}

// The live count line, or null to hide it: no data, or nothing open.
export function fieldCountLine(page: FieldPage, counts: FieldCounts | null): string | null {
  if (!counts) return null;
  const total = counts.ausbildungCount + counts.universityCount;
  if (total <= 0) return null;
  return `${total} ${total === 1 ? page.countNoun.one : page.countNoun.many} on NOVIRA right now, each reviewed by NOVIRA before it is shown.`;
}
