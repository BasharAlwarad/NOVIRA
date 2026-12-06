import type { ProfileSnapshot } from '@/lib/contracts/leads';

export type OpportunityCountsRequest = ProfileSnapshot;

// One real match shown before signup (App-Review.md A6) — title, city,
// path and fit label only. Mirrors OpportunityCountsEndpoints.cs.
export interface MatchTeaser {
  title: string;
  location: string | null;
  path: 'Ausbildung' | 'University';
  fitLabel: string;
}

export interface OpportunityCountsResponse {
  ausbildungCount: number;
  universityCount: number;
  topMatch: MatchTeaser | null;
}
