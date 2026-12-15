// The public guide pages (MVP plan §1.6 item 3, order and target searches
// from docs/research/SEO-Keyword-Study.md). One list for the home page,
// the footer and the sitemap, so a new guide only needs adding here.
export interface GuideLink {
  path: string;
  title: string;
  summary: string;
}

export const GUIDES: GuideLink[] = [
  {
    path: '/guides/ausbildung-from-egypt',
    title: 'Ausbildung in Germany from Egypt',
    summary: 'The steps, the German level, the documents, the money the embassy asks for, and training pay by field.',
  },
  {
    path: '/guides/german-level',
    title: 'The German level you need',
    summary: 'Who asks for which level (visa, company, university, nursing licence), accepted certificates, and where to learn and test in Egypt.',
  },
  {
    path: '/guides/study-from-egypt',
    title: 'Studying in Germany from Egypt',
    summary: 'The Thanaweya Amma and the Studienkolleg, applying through uni-assist, tuition and living costs, the blocked account and the student visa.',
  },
  {
    path: '/guides/recognition',
    title: 'Recognition of Egyptian qualifications',
    summary: 'When a qualification from Egypt needs recognition to work in Germany, the regulated health professions, steps, time and cost, nurses, and free advice.',
  },
  {
    path: '/guides/fake-job-offers',
    title: 'How to spot a fake Germany job offer',
    summary: 'Warning signs, the fees German law says you never owe, what the embassy in Cairo warns about, and how to check a recruiter in Egypt.',
  },
];

// The page listing every guide and field page (§1.6 item 6), also the
// middle step of their breadcrumbs.
export const GUIDES_INDEX = { path: '/guides', title: 'Guides' };

const guide = (path: string) => GUIDES.find((g) => g.path === path)!;

// The result page's "Guides for your path": by the path the result is about,
// plus recognition for a regulated field. The fake-offer guide always.
export function guidesForProfile(path: 'university' | 'ausbildung' | 'employment' | 'unsure', regulatedField: boolean): GuideLink[] {
  const paths =
    path === 'university'
      ? ['/guides/study-from-egypt', '/guides/german-level']
      : path === 'ausbildung'
        ? ['/guides/ausbildung-from-egypt', '/guides/german-level']
        : ['/guides/german-level'];
  if (regulatedField) paths.push('/guides/recognition');
  paths.push('/guides/fake-job-offers');
  return paths.map(guide);
}
