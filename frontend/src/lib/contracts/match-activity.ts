import type { OpportunityPath } from '@/lib/contracts/opportunities';

// Mirrors backend/Models/MatchActivity.cs's MatchStatus. A small,
// self-reported set (docs/engineering/studies/Match-Activity-Study.md §3): before applying, in
// progress, and closed outcomes.
export type MatchStatus =
  | 'Saved'
  | 'NotInterested'
  | 'Applied'
  | 'Interview'
  | 'Offer'
  | 'Rejected'
  | 'NoResponse'
  | 'Withdrawn';

// Mirrors MatchStatusReasons in the same file — fixed keys, labels here.
export type NotInterestedReason =
  | 'WrongField'
  | 'WrongLocation'
  | 'PayOrCost'
  | 'LanguageTooHigh'
  | 'StartDate'
  | 'NotMyPath'
  | 'Other';

export type RejectedReason =
  | 'Language'
  | 'DocumentsOrRecognition'
  | 'Qualifications'
  | 'VisaOrResidence'
  | 'PositionFilled'
  | 'NoReasonGiven'
  | 'Other';

export type MatchStatusReason = NotInterestedReason | RejectedReason;

// Mirrors backend/Endpoints/MatchActivityEndpoints.cs's MatchActivityResponse
// — the user's own status for one match. Absence from the list means "not
// decided yet". Every change is also kept in a server-side history
// (MatchEvent), so clearing a status here doesn't erase what happened.
//
// opportunityTitle/opportunityProvider/opportunityPath are a snapshot taken
// when the match was first marked, not a live join, so archived
// opportunities (which drop out of /matches) keep their display data.
// isArchived is a live check against the opportunity's current status.
export interface MatchActivity {
  opportunityId: string;
  status: MatchStatus;
  reason: MatchStatusReason | null;
  reasonNote: string | null;
  appliedAt: string | null;
  statusChangedAt: string;
  opportunityTitle: string;
  opportunityProvider: string;
  opportunityPath: OpportunityPath;
  isArchived: boolean;
}

export interface SetMatchStatusRequest {
  status: MatchStatus;
  reason?: MatchStatusReason | null;
  reasonNote?: string | null;
}

// Mirrors backend/Endpoints/MatchActivityEndpoints.cs's MatchFunnelResponse
// (docs/engineering/studies/Match-Activity-Study.md step 4). shown/applied/interview/offer are
// cumulative funnel stages ("reached at least"); the rest are counts of the
// current status. All self-reported.
export interface MatchFunnel {
  shown: number;
  applied: number;
  interview: number;
  offer: number;
  waiting: number;
  saved: number;
  hidden: number;
  rejected: number;
  noResponse: number;
  withdrawn: number;
}

// Mirrors backend/Services/MatchInsightsService.cs — rule-based suggestions
// from the user's own match history (docs/engineering/studies/Match-Activity-Study.md step 5). `id`
// changes when the count behind a tip changes, so a dismissed tip only
// returns if there's more behind it.
export interface MatchInsightLink {
  label: string;
  href: string;
  external: boolean;
}

export interface MatchInsight {
  id: string;
  title: string;
  body: string;
  links: MatchInsightLink[];
}
