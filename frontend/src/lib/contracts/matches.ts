import type { OpportunityLanguageLevel, OpportunityPath } from '@/lib/contracts/opportunities';
import type { EffectiveTier } from '@/lib/contracts/account';

// Mirrors backend/Services/MatchingService.cs's MatchResult/MatchFactor —
// the real signup payoff: full match details (not just counts, unlike
// opportunity-counts.ts), for the logged-in user's own profile only.
export interface MatchFactor {
  label: string;
  positive: boolean;
}

export interface MatchResult {
  opportunityId: string;
  title: string;
  provider: string;
  location: string | null;
  path: OpportunityPath;
  fitLabel: string;
  factors: MatchFactor[];
  // Real Opportunity fields (added 2026-09-29) — already-verified data that
  // wasn't previously surfaced here. All nullable in real data (especially
  // on Bundesagentur-synced Ausbildung rows), so the UI must omit rather
  // than show an empty placeholder for whichever ones are missing.
  description: string | null;
  sourceUrl: string | null;
  monthlyCompensationEur: number | null;
  tuitionFeeEur: number | null;
  startDate: string | null; // yyyy-MM-dd
  applicationDeadline: string | null; // yyyy-MM-dd
  // When this opportunity became visible to users (admin-approved it) —
  // added 2026-10-04 for the "new" highlight on /matches. Null for an
  // opportunity approved before this field existed.
  reviewedAt: string | null;
  // Why this match sits lower than its fit label suggests — set when the
  // user's own "Not interested" reasons moved it down (backend
  // MatchPreferenceRanker). Null otherwise.
  rankingNote?: string | null;
  // Set when this listing is in a field related to the user's, not the
  // same one (docs/engineering/studies/Matching-Algorithm-Study.md §9) — the listing's own field
  // key. Null = exact field match.
  relatedOccupationField?: string | null;
  // Set when this listing is in one of the fields the user would like to
  // move into (study §10) — that field's key. The card itself shows this
  // through the backend's "In a field you'd like to move into" reason.
  targetOccupationField?: string | null;
  // Duales Studium: a bachelor's + paid company training (study §11).
  isDualStudy?: boolean;
  // G2 (2026-12-09): languages this listing asks for that the user's level
  // (verified first) doesn't reach. Empty or missing = nothing to show.
  languageGaps?: MatchLanguageGap[];
}

export interface MatchLanguageGap {
  language: 'German' | 'English';
  required: OpportunityLanguageLevel;
  yourLevel: OpportunityLanguageLevel | null;
}

// Mirrors backend/Endpoints/MatchingEndpoints.cs's StateCount — an
// aggregate count only, computed from the user's full match list
// regardless of tier (see that file's comment for why this is safe to send
// in full even pre-unlock).
export interface StateCount {
  state: string;
  count: number;
}

// Mirrors backend/Endpoints/MatchingEndpoints.cs's PathCount — added
// 2026-11-01 alongside the Free-tier one-per-path change below, same
// "aggregate count only, safe pre-unlock" rule as StateCount.
// Mirrors PathStateCount: StateCount split by path, so the Map view of
// /matches follows the path tab (2026-12-23). Same "counts only" rule.
export interface PathStateCount {
  path: OpportunityPath;
  state: string;
  count: number;
}

export interface PathCount {
  path: OpportunityPath;
  count: number;
}

// Mirrors backend/Endpoints/MatchingEndpoints.cs's MatchesResponse — a
// Free-tier user gets one real match per path (University + Ausbildung,
// changed 2026-11-01 from a single overall top match — see that file's
// comment for why) plus blurredCount, never real data for the rest. Tier1+
// gets the full list with blurredCount always 0.
export interface MatchesResponse {
  effectiveTier: EffectiveTier;
  // Phase 5 (docs/product/Monetization-Strategy.md §4.2e's in-app expiry reminder) —
  // added so AccessStatus (components/access-status.tsx) can render on
  // /matches, not just /account. See Account.lapsedTier's own comment for
  // why tierExpiresAt alone isn't enough.
  tierExpiresAt: string | null;
  lapsedTier: 'Tier1' | 'Tier2' | null;
  lapsedTierExpiresAt: string | null;
  matches: MatchResult[];
  blurredCount: number;
  stateBreakdown: StateCount[];
  pathBreakdown: PathCount[];
  // The path tab to open when the URL has no ?section= — the user's
  // desired path if it has matches (backend MatchingEndpoints.DefaultSection).
  defaultSection: OpportunityPath;
  // B3 free trial (2026-12-09). effectiveTier above stays the PAID tier;
  // during the trial it is 'Free' but every match comes back unlocked.
  // newSinceTrialCount: locked matches never shown, set only after the
  // trial ended. Both null for accounts without a trial.
  // G3 (2026-12-09): the user's own occupation field, verified first.
  occupationField?: string | null;
  // G11 (2026-12-09): approved listings in that field (all paths).
  fieldListingCount?: number | null;
  // Missing from a backend older than 2026-12-23: the map then falls back
  // to stateBreakdown (all paths).
  stateBreakdownByPath?: PathStateCount[];
  trialEndsAt?: string | null;
  newSinceTrialCount?: number | null;
}
