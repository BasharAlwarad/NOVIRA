import type { Metadata } from 'next';
import { Tier2Plan } from '@/components/plan-pages/tier2-plan';
import { TIER2_PAGE } from '@/lib/i18n/messages/plan-pages';

// Not indexed until stage C of §1.7 (hreflang, sitemap); the founder checks
// the Arabic wording first (docs/engineering/architecture/languages.md).
export const metadata: Metadata = {
  alternates: { canonical: '/ar/plans/tier-2' },
  title: TIER2_PAGE.ar.metaTitle,
  description: TIER2_PAGE.ar.metaDescription,
  robots: { index: false, follow: true },
};

export default function ArabicTier2PlanPage() {
  return <Tier2Plan lang="ar" />;
}
