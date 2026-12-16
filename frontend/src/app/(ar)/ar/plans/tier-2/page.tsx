import type { Metadata } from 'next';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { Tier2Plan } from '@/components/plan-pages/tier2-plan';
import { TIER2_PAGE } from '@/lib/i18n/messages/plan-pages';

// Indexed, with hreflang links, once ARABIC_INDEXABLE is on (lib/i18n),
// after the founder has checked the Arabic wording.
export const metadata: Metadata = {
  alternates: pageAlternates('/plans/tier-2', 'ar'),
  title: TIER2_PAGE.ar.metaTitle,
  description: TIER2_PAGE.ar.metaDescription,
  robots: arabicRobots(),
};

export default function ArabicTier2PlanPage() {
  return <Tier2Plan lang="ar" />;
}
