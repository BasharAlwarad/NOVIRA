import type { ProfileSnapshot } from '@/lib/contracts/leads';

export type OpportunityCountsRequest = ProfileSnapshot;

// One real match shown before signup (docs/product/App-Review.md A6) — title, city,
// path and fit label only. Mirrors OpportunityCountsEndpoints.cs.
export interface MatchTeaser {
  title: string;
  location: string | null;
  path: 'Ausbildung' | 'University';
  fitLabel: string;
  // Set when the teaser is in a related field, not the user's own (§9).
  relatedField?: string | null;
  // Set when the teaser is in a field the user would like to move into (§10).
  targetField?: string | null;
}

export interface OpportunityCountsResponse {
  ausbildungCount: number;
  universityCount: number;
  topMatch: MatchTeaser | null;
  // The part of each count from related fields — already included above.
  ausbildungRelatedCount?: number;
  universityRelatedCount?: number;
  // G11: approved listings in the visitor's own field (all paths); null when no field.
  fieldListingCount?: number | null;
}

// §1.6 item 4 field pages: open approved listings in one field, per path.
// Mirrors FieldCountsResponse in OpportunityCountsEndpoints.cs.
export interface FieldCountsResponse {
  field: string;
  ausbildungCount: number;
  universityCount: number;
}
