import type { Metadata } from 'next';
import { Tier1Plan } from '@/components/plan-pages/tier1-plan';
import { TIER1_PAGE } from '@/lib/i18n/messages/plan-pages';
import { TIER1_PRICE_EUR } from '@/lib/tier-pricing';

// Not indexed until stage C of §1.7 (hreflang, sitemap); the founder checks
// the Arabic wording first (docs/engineering/architecture/languages.md).
export const metadata: Metadata = {
  alternates: { canonical: '/ar/plans/tier-1' },
  title: TIER1_PAGE.ar.metaTitle,
  description: TIER1_PAGE.ar.metaDescription(TIER1_PRICE_EUR),
  robots: { index: false, follow: true },
};

export default function ArabicTier1PlanPage() {
  return <Tier1Plan lang="ar" />;
}
