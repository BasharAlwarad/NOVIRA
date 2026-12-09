import type { ProfileSnapshot, VerifiedProfile } from '@/lib/contracts/leads';

// Mirrors backend/Endpoints/AccountEndpoints.cs's AccountResponse — a
// signed-in user's own view of their own data (same profile fields as
// AdminUserDetail, minus the admin-only fraud-review fields).
export type EffectiveTier = 'Free' | 'Tier1' | 'Tier2' | 'Tier3';

export interface Account extends ProfileSnapshot, VerifiedProfile {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
  profileUpdatedAt: string | null;
  effectiveTier: EffectiveTier;
  // When the current tier's access runs out — null means permanent (a
  // legacy pre-monthly-model purchase, the Tier3-refund floor, or Free
  // itself has nothing to expire). Added for the monthly-access restructure
  // (docs/product/Monetization-Strategy.md §4.2e).
  tierExpiresAt: string | null;
  // Phase 5 (docs/product/Monetization-Strategy.md §4.2e's in-app expiry reminder) —
  // populated only when effectiveTier is Free and a Tier1/2 purchase
  // lapsed recently (see EffectiveTierCalculator.ComputeLapsedTier's own
  // comment for why TierExpiresAt alone can't cover this: by the time
  // access has genuinely just expired, effectiveTier has already dropped
  // to Free and TierExpiresAt has already gone back to null).
  lapsedTier: 'Tier1' | 'Tier2' | null;
  lapsedTierExpiresAt: string | null;
  // Non-null while the account-deletion cooling-off window is active — see
  // backend/Endpoints/AccountEndpoints.cs.
  deletionScheduledFor: string | null;
  // B3 free trial end; null = no trial. effectiveTier stays paid-only.
  trialEndsAt?: string | null;
}
