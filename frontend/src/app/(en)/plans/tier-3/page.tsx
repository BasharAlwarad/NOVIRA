import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import { Tier3Plan } from '@/components/plan-pages/tier3-plan';
import { TIER3_PAGE } from '@/lib/i18n/messages/plan-pages';

export const metadata: Metadata = {
  alternates: pageAlternates('/plans/tier-3', 'en'),
  title: TIER3_PAGE.en.metaTitle,
  description: TIER3_PAGE.en.metaDescription,
};

export default function Tier3PlanPage() {
  return <Tier3Plan lang="en" />;
}
