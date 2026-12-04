import type { EffectiveTier } from '@/lib/contracts/account';

// Mirrors backend/Endpoints/PurchasesEndpoints.cs's VerifySessionRequest/
// VerifySessionResponse.
export type PurchaseTier = 'Tier1' | 'Tier2' | 'Tier3';

export interface VerifySessionRequest {
  tier: PurchaseTier;
  sessionId: string;
}

export interface VerifySessionResponse {
  effectiveTier: EffectiveTier;
  alreadyProcessed: boolean;
  // When the current tier's paid period ends (Gold: next monthly fee due);
  // null for grandfathered never-expiring access.
  accessUntil: string | null;
  // This payment stacked a month onto a still-running one.
  renewed: boolean;
}
