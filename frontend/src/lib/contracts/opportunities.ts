export type OpportunityPath = 'University' | 'Ausbildung';
export type OpportunityStatus = 'Pending' | 'Approved' | 'Denied' | 'Archived';
export type OpportunitySource = 'Manual' | 'Bundesagentur' | 'AiResearch';

// Mirrors backend/Models/Opportunity.cs's LanguageLevel — CEFR values plus
// the frontend's casual englishLevel scale (Beginner/Intermediate/Advanced/
// Fluent) interleaved near their approximate CEFR equivalent, in corrected
// ordinal order (see the backend enum's comment for the full reasoning —
// the frontend's own assessment LanguageLevel declares these in a different,
// non-ordinal order across two disjoint question option sets).
export type OpportunityLanguageLevel =
  | 'None'
  | 'A1'
  | 'Beginner'
  | 'A2'
  | 'B1'
  | 'Intermediate'
  | 'B2'
  | 'C1'
  | 'Advanced'
  | 'C1Plus'
  | 'Fluent';

export type OpportunityEducationLevel =
  | 'HighSchool'
  | 'TechnicalDiploma'
  | 'Bachelors'
  | 'Masters'
  | 'Doctorate';

// The manual-curation counterpart to the Ausbildung sync — for sources with
// no API (currently: all University data). Source/Status are always
// Manual/Pending server-side, not accepted from the client — see
// backend/Endpoints/OpportunitiesAdminEndpoints.cs's CreateOpportunityRequest.
export interface CreateOpportunityRequest {
  title: string;
  provider: string;
  path: OpportunityPath;
  location: string | null;
  description: string | null;
  sourceUrl: string | null;
  occupationField: string | null;
  requiredGermanLevel: OpportunityLanguageLevel | null;
  requiredEnglishLevel: OpportunityLanguageLevel | null;
  requiresCertifiedLanguageProof: boolean;
  minEducationLevel: OpportunityEducationLevel | null;
  monthlyCompensationEur: number | null;
  tuitionFeeEur: number | null;
  startDate: string | null;
  applicationDeadline: string | null;
}

export interface Opportunity {
  id: string;
  title: string;
  provider: string;
  path: OpportunityPath;
  location: string | null;
  description: string | null;
  sourceUrl: string | null;
  source: OpportunitySource;
  sourceRef: string | null;
  occupationField: string | null;
  requiredGermanLevel: OpportunityLanguageLevel | null;
  requiredEnglishLevel: OpportunityLanguageLevel | null;
  requiresCertifiedLanguageProof: boolean;
  minEducationLevel: OpportunityEducationLevel | null;
  monthlyCompensationEur: number | null;
  tuitionFeeEur: number | null;
  startDate: string | null;
  applicationDeadline: string | null;
  status: OpportunityStatus;
  createdAt: string;
  reviewedAt: string | null;
  archivedAt: string | null;
  archiveReason: string | null;
  staleCheckMissCount: number;
  // Duales Studium: a bachelor's + paid company training, stored under
  // University (docs/engineering/studies/Matching-Algorithm-Study.md §11).
  isDualStudy: boolean;
}

// POST /admin/opportunities/bulk-status (bulk review, 2026-12-21): only
// Pending listings change; the others come back in `skipped` with a reason.
export interface BulkOpportunityStatusResult {
  updated: Opportunity[];
  skipped: { id: string; reason: string }[];
}
