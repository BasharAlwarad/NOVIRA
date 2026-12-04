import type { OpportunityPath } from '@/lib/contracts/opportunities';

// Mirrors backend/Endpoints/MatchAnalyticsAdminEndpoints.cs.
// Reason is a fixed key (NotInterested/Rejected lists in lib/match-status.ts),
// or "NoReason" when the user marked without picking one.
export interface AdminReasonCount {
  reason: string;
  count: number;
}

export interface AdminMatchTotals {
  usersWithActivity: number;
  shown: number;
  openedSource: number;
  saved: number;
  hidden: number;
  applied: number;
  interview: number;
  offer: number;
  waiting: number;
  rejected: number;
  noResponse: number;
  withdrawn: number;
}

export interface AdminFitOutcome {
  // "Strong fit" | "Possible fit" | "Limited fit" | "Unknown"
  fitLabel: string;
  applied: number;
  interview: number;
  offer: number;
  rejected: number;
  noResponse: number;
  waiting: number;
}

export interface AdminProviderMatchStats {
  provider: string;
  applied: number;
  heardBack: number;
  noResponse: number;
  waiting: number;
  withdrawn: number;
}

export interface AdminOpportunityMatchStats {
  opportunityId: string;
  title: string;
  provider: string;
  path: OpportunityPath;
  isArchived: boolean;
  shown: number;
  openedSource: number;
  saved: number;
  hidden: number;
  hideReasons: AdminReasonCount[];
  applied: number;
  interview: number;
  offer: number;
  rejected: number;
  noResponse: number;
}

export interface AdminMatchAnalytics {
  totals: AdminMatchTotals;
  hideReasons: AdminReasonCount[];
  rejectionReasons: AdminReasonCount[];
  fitOutcomes: AdminFitOutcome[];
  providers: AdminProviderMatchStats[];
  opportunities: AdminOpportunityMatchStats[];
}
