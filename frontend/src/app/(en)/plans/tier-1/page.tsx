import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import { Tier1Plan } from '@/components/plan-pages/tier1-plan';
import { TIER1_PAGE } from '@/lib/i18n/messages/plan-pages';
import { TIER1_PRICE_EUR } from '@/lib/tier-pricing';

export const metadata: Metadata = {
  alternates: pageAlternates('/plans/tier-1', 'en'),
  title: TIER1_PAGE.en.metaTitle,
  description: TIER1_PAGE.en.metaDescription(TIER1_PRICE_EUR),
};

export default function Tier1PlanPage() {
  return <Tier1Plan lang="en" />;
}
