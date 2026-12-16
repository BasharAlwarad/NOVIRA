import type {
  MatchStatus,
  MatchStatusReason,
  NotInterestedReason,
  RejectedReason,
} from '@/lib/contracts/match-activity';
import type { OpportunityPath } from '@/lib/contracts/opportunities';
import type { Lang } from '@/lib/i18n';
import { matchStatusText, notInterestedReasons, rejectedReasons } from '@/lib/i18n/messages/matches';

// Labels and groupings for the match tracker (docs/engineering/studies/Match-Activity-Study.md §3/§6).
// Everything a user sets here is self-reported — NOVIRA never sees the real
// outcome, which happens between the user and the employer/university.

// The positive outcome is worded per path (study §9, decision 3): a
// university admits you, an Ausbildung employer makes you an offer.
// The wording lives in lib/i18n/messages/matches.ts (English and Arabic).
export function matchStatusLabel(status: MatchStatus, path: OpportunityPath | null, lang: Lang = 'en'): string {
  return matchStatusText(status, path, lang);
}

export const NOT_INTERESTED_REASON_LABELS: Record<NotInterestedReason, string> = notInterestedReasons('en');

export const REJECTED_REASON_LABELS: Record<RejectedReason, string> = rejectedReasons('en');

export function reasonLabel(status: MatchStatus, reason: MatchStatusReason | null, lang: Lang = 'en'): string | null {
  if (!reason) return null;
  if (status === 'NotInterested') return notInterestedReasons(lang)[reason as NotInterestedReason] ?? null;
  if (status === 'Rejected') return rejectedReasons(lang)[reason as RejectedReason] ?? null;
  return null;
}

export const CLOSED_STATUSES: MatchStatus[] = ['Offer', 'Rejected', 'NoResponse', 'Withdrawn'];

// The statuses offered once a user has applied, in the order they happen.
export const AFTER_APPLYING_STATUSES: MatchStatus[] = [
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
  'NoResponse',
  'Withdrawn',
];

export function isClosed(status: MatchStatus | undefined): boolean {
  return status !== undefined && CLOSED_STATUSES.includes(status);
}

export function isAfterApplying(status: MatchStatus | undefined): boolean {
  return status !== undefined && AFTER_APPLYING_STATUSES.includes(status);
}

// Sort order on /matches: undecided first (the founder's original "show
// what I haven't acted on first"), then saved, in progress, closed, and
// hidden last.
export function statusSortRank(status: MatchStatus | undefined): number {
  switch (status) {
    case undefined:
      return 0;
    case 'Saved':
      return 1;
    case 'Applied':
      return 2;
    case 'Interview':
      return 3;
    case 'Offer':
      return 4;
    case 'Rejected':
    case 'NoResponse':
    case 'Withdrawn':
      return 5;
    case 'NotInterested':
      return 6;
  }
}
