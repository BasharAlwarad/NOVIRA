import type { Metadata } from 'next';
import { FieldPageView } from '@/components/field-page-view';
import { FIELD_PAGES, fieldPage, fieldPagePath } from '@/lib/field-pages';
import { pageAlternates } from '@/lib/i18n';

// Public field pages (MVP plan §1.6 item 4); the page itself is
// components/field-page-view.tsx, shared with the Arabic route. Only the
// fields in FIELD_PAGES exist; anything else is 404.

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return FIELD_PAGES.map((p) => ({ field: p.slug }));
}

export async function generateMetadata({ params }: PageProps<'/fields/[field]'>): Promise<Metadata> {
  const page = fieldPage((await params).field);
  if (!page) return {};
  return {
    alternates: pageAlternates(fieldPagePath(page.slug), 'en'),
    title: page.metaTitle,
    description: page.description,
  };
}

export default async function FieldPage({ params }: PageProps<'/fields/[field]'>) {
  return <FieldPageView slug={(await params).field} />;
}
