import type { Metadata } from 'next';
import { GuidesIndex } from '@/components/guides-index';
import { GUIDES_INDEX } from '@/lib/guides';
import { pageAlternates } from '@/lib/i18n';
import { GUIDES_INDEX_MESSAGES } from '@/lib/i18n/messages/guides';

export const metadata: Metadata = {
  alternates: pageAlternates(GUIDES_INDEX.path, 'en'),
  title: GUIDES_INDEX_MESSAGES.en.metaTitle,
  description: GUIDES_INDEX_MESSAGES.en.metaDescription,
};

export default function GuidesIndexPage() {
  return <GuidesIndex />;
}
