import type { Metadata } from 'next';
import { Tier3Plan } from '@/components/plan-pages/tier3-plan';
import { TIER3_PAGE } from '@/lib/i18n/messages/plan-pages';

// Not indexed until stage C of §1.7 (hreflang, sitemap); the founder checks
// the Arabic wording first (docs/engineering/architecture/languages.md).
export const metadata: Metadata = {
  alternates: { canonical: '/ar/plans/tier-3' },
  title: TIER3_PAGE.ar.metaTitle,
  description: TIER3_PAGE.ar.metaDescription,
  robots: { index: false, follow: true },
};

export default function ArabicTier3PlanPage() {
  return <Tier3Plan lang="ar" />;
}
