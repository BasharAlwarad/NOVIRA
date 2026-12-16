import type { Metadata } from 'next';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { Tier3Plan } from '@/components/plan-pages/tier3-plan';
import { TIER3_PAGE } from '@/lib/i18n/messages/plan-pages';

// Indexed, with hreflang links, once ARABIC_INDEXABLE is on (lib/i18n),
// after the founder has checked the Arabic wording.
export const metadata: Metadata = {
  alternates: pageAlternates('/plans/tier-3', 'ar'),
  title: TIER3_PAGE.ar.metaTitle,
  description: TIER3_PAGE.ar.metaDescription,
  robots: arabicRobots(),
};

export default function ArabicTier3PlanPage() {
  return <Tier3Plan lang="ar" />;
}
