import type { Metadata } from 'next';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { Tier1Plan } from '@/components/plan-pages/tier1-plan';
import { TIER1_PAGE } from '@/lib/i18n/messages/plan-pages';
import { TIER1_PRICE_EUR } from '@/lib/tier-pricing';

// Indexed, with hreflang links, once ARABIC_INDEXABLE is on (lib/i18n),
// after the founder has checked the Arabic wording.
export const metadata: Metadata = {
  alternates: pageAlternates('/plans/tier-1', 'ar'),
  title: TIER1_PAGE.ar.metaTitle,
  description: TIER1_PAGE.ar.metaDescription(TIER1_PRICE_EUR),
  robots: arabicRobots(),
};

export default function ArabicTier1PlanPage() {
  return <Tier1Plan lang="ar" />;
}
