import type { Metadata } from 'next';
import { FieldPageView } from '@/components/field-page-view';
import { FIELD_PAGES, fieldPage, fieldPagePath } from '@/lib/field-pages';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';

// The Arabic field pages (§1.7 stage C): same component as the English route.

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return FIELD_PAGES.map((p) => ({ field: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ field: string }> }): Promise<Metadata> {
  const page = fieldPage((await params).field);
  if (!page) return {};
  const path = fieldPagePath(page.slug);
  return {
    alternates: pageAlternates(path, 'ar'),
    title: ARABIC_LINK_TEXT[path]?.title ?? page.metaTitle,
    description: ARABIC_LINK_TEXT[path]?.summary ?? page.description,
    robots: arabicRobots(),
  };
}

export default async function ArabicFieldPage({ params }: { params: Promise<{ field: string }> }) {
  return <FieldPageView slug={(await params).field} lang="ar" />;
}
