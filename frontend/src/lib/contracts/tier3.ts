import type { ProfileDesiredPath } from './leads';

// Mirrors backend/Models/Tier3Case.cs's Tier3CaseStatus.
export type Tier3CaseStatus =
  | 'Requested'
  | 'ConsultationScheduled'
  | 'AgreementSigned'
  | 'ActiveSearch'
  | 'ApplicationSubmitted'
  | 'Secured'
  | 'Complete'
  | 'Refunded';

// Mirrors backend/Endpoints/Tier3Endpoints.cs's Tier3CaseResponse — the
// signed-in user's own view of their Tier 3 case. One per user (not per
// opportunity) — see the backend model's own comment for why.
//
// monthlyAmountEur (renamed from upfrontAmountEur, 2026-12-01 monthly-access
// restructure — docs/product/Monetization-Strategy.md §4.2e): the carry-up-adjusted
// amount for the FIRST monthly payment only, frozen at send-agreement time.
// Renewals charge the full rate — see tier-pricing.ts's
// TIER3_FULL_MONTHLY_EUR. path is null until the agreement is sent (frozen
// from the user's DesiredPath at that moment) — University carries a
// success fee, Ausbildung does not.
// isPaymentOverdue (Phase 4, docs/product/Monetization-Strategy.md §4.2e's "Gold
// mid-case handling"): true only once the case is genuinely underway
// (AgreementSigned/ActiveSearch/ApplicationSubmitted/Secured — never while
// still Requested/ConsultationScheduled, since no payment has happened yet,
// and never once Complete/Refunded) and no active Tier3 purchase currently
// covers it. The case keeps moving either way — this is purely a "you're
// behind, pay when you can" signal, not an access gate.
export interface Tier3Case {
  id: string;
  status: Tier3CaseStatus;
  isPaymentOverdue: boolean;
  path: ProfileDesiredPath | null;
  targetOpportunityTitle: string | null;
  targetOpportunityProvider: string | null;
  agreementSentAt: string | null;
  agreementText: string | null;
  monthlyAmountEur: number | null;
  signedAt: string | null;
  successFeeRequestedAt: string | null;
  successFeePaidAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  // End of the currently paid Gold month, null when none is running. Paying
  // early stacks the next month onto this date (PurchasesEndpoints.cs).
  currentPeriodEndsAt: string | null;
}

// Mirrors backend/Endpoints/Tier3AdminEndpoints.cs's AdminTier3CaseResponse.
export interface AdminTier3Case {
  id: string;
  userId: string;
  userEmail: string;
  status: Tier3CaseStatus;
  isPaymentOverdue: boolean;
  path: ProfileDesiredPath | null;
  targetOpportunityId: string | null;
  targetOpportunityTitle: string | null;
  targetOpportunityProvider: string | null;
  adminNotes: string | null;
  agreementSentAt: string | null;
  monthlyAmountEur: number | null;
  signedAt: string | null;
  successFeeRequestedAt: string | null;
  successFeePaidAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}
