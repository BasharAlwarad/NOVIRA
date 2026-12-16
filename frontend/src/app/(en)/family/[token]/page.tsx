import type { Metadata } from 'next';
import { FamilyPage } from '@/components/family-page';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// The token is the only key: never indexed, and no referrer to the official sites it links.
export const metadata: Metadata = {
  title: PAGE_META.en.familyTitle,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <FamilyPage token={token} lang="en" />;
}
