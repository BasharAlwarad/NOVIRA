// The free account-signup boundary (docs/product/Plan.md §4) — email-only magic-link
// auth, no password. The raw session token never appears in these
// client-visible shapes; it lives only in the HttpOnly cookie the Next.js
// Route Handler sets, never in a JSON response body a client script could
// read (see frontend/src/app/api/auth/verify/route.ts).

import type { ProfileSnapshot } from '@/lib/contracts/leads';
import type { EffectiveTier } from '@/lib/contracts/account';

// profile is optional (verifying an email doesn't require a completed
// assessment) but SignupPrompt always sends it when available, same as
// OpportunityCounts and SignupPrompt's own "Save & email me" action
// (merged in from the old standalone SaveResultPrompt, 2026-11-29) —
// otherwise a user who signs up without ever having a profile captured
// first lands on a Users row with an empty profile, and /matches' hard
// filters correctly find nothing.
export interface RequestLinkRequest {
  email: string;
  profile?: ProfileSnapshot | null;
  // Set by the standalone /signin page (2026-12-21): the profile is used
  // only if the account has none yet, so answers left in this browser by
  // someone else never replace the account's own. SignupPrompt leaves it
  // unset: there the person has just answered and chooses to save them.
  keepExistingProfile?: boolean;
}

export interface RequestLinkResponse {
  emailSent: boolean;
}

// Either the link's token, or the email plus the 6-digit code from the
// same email (added 2026-12-06, docs/product/App-Review.md A4).
export type VerifyRequest = { token: string } | { email: string; code: string };

// hasProfile (added 2026-08-28) — whether a real Tier 1 profile snapshot
// has ever been written to this account. Lets the caller land a
// profile-less fresh signup (via the standalone /signin page) somewhere
// useful (/account) instead of /matches, which would otherwise just show
// an unexplained empty result.
export interface VerifyResponse {
  email: string;
  hasProfile: boolean;
  // This sign-in started the 14-day trial (B3 analytics, 2026-12-21).
  trialStarted: boolean;
}

export interface MeResponse {
  id: string;
  email: string;
  hasProfile: boolean;
  effectiveTier: EffectiveTier;
  deletionScheduledFor: string | null;
  // B3 free trial end (the backend already sends it); null = no trial.
  trialEndsAt?: string | null;
}
