'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { getCurrentUser } from '@/lib/api/auth';
import { fetchMyMatches, NotSignedInError } from '@/lib/api/matches';
import { listMyCvRequests, requestCv } from '@/lib/api/cv-requests';
import { fetchMyMatchFunnel, fetchMyMatchInsights, listMyMatchActivity, recordOpenedSource } from '@/lib/api/match-activity';
import type { MatchResult, PathCount, StateCount } from '@/lib/contracts/matches';
import type { CvRequest, CvRequestStatus } from '@/lib/contracts/cv-requests';
import type { MatchActivity, MatchFunnel, MatchInsight } from '@/lib/contracts/match-activity';
import { isAfterApplying, isClosed, matchStatusLabel, statusSortRank } from '@/lib/match-status';
import { LanguagePath } from '@/components/language-path';
import { RecognitionNote } from '@/components/recognition-note';
import { CareerOutlookCard } from '@/components/career-outlook';
import { MatchStatusAction } from '@/components/match-status-action';
import { MatchFunnelCard } from '@/components/match-funnel';
import { MatchInsightsCard } from '@/components/match-insights';
import type { EffectiveTier } from '@/lib/contracts/account';
import {
  APPLICATION_HELP_PRICE_EUR,
  buildApplicationHelpLink,
  isApplicationHelpEnabled,
} from '@/lib/application-help';
import {
  TIER1_PRICE_EUR,
  getTier1PaymentLink,
  getTier2PriceEur,
  isTier1PurchaseEnabled,
  isTier2PurchaseEnabled,
} from '@/lib/tier-pricing';
import { TierUpgradeOptions } from '@/components/tier-upgrade-options';
import { AccessStatus } from '@/components/access-status';
import { TrialStatus } from '@/components/trial-status';
import { Tier3RequestCard } from '@/components/tier3-request';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { GermanyMatchesMapLoading } from '@/components/germany-matches-map-shell';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { hasStartDatePassed } from '@/lib/start-date';
import { localizedHref, type Lang } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { formatFullDate, formatMonthYear, MATCHES_MESSAGES, noMatchesReason } from '@/lib/i18n/messages/matches';
import { matchFactorText, rankingNoteText } from '@/lib/i18n/messages/match-reasons';
import { ENGINE_TEXT_AR } from '@/lib/i18n/messages/result';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';

type PageState =
  | { status: 'loading' }
  | { status: 'not-signed-in' }
  | { status: 'error' }
  | {
      status: 'loaded';
      matches: MatchResult[];
      blurredCount: number;
      effectiveTier: EffectiveTier;
      tierExpiresAt: string | null;
      lapsedTier: 'Tier1' | 'Tier2' | null;
      lapsedTierExpiresAt: string | null;
      trialEndsAt: string | null;
      newSinceTrialCount: number | null;
      // G3: the user's own field (verified first), for the recognition note.
      occupationField: string | null;
      fieldListingCount: number | null;
      hasProfile: boolean;
      stateBreakdown: StateCount[];
      pathBreakdown: PathCount[];
      defaultSection: MatchTab;
      cvRequests: CvRequest[];
      matchActivity: MatchActivity[];
    };

// Why a profile has no matches at all, with the way to change the answers
// (MVP §1.9, 2026-12-21; wording in messages/matches.ts noMatchesReason).
function NoMatchesReason({ occupationField, fieldListingCount }: { occupationField: string | null; fieldListingCount: number | null }) {
  const lang = useLang();
  const fieldName = occupationField ? occupationFieldName(occupationField, occupationFieldLabel(occupationField), lang) : null;
  return (
    <>
      {noMatchesReason(fieldName, fieldListingCount, lang)}{' '}
      <Link href={localizedHref('/assessment/edit', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
        {MATCHES_MESSAGES[lang].editAnswers}
      </Link>
    </>
  );
}

// Five differently-shaped placeholder cards, mixed rather than repeated
// identically — see docs/product/Monetization-Strategy.md §4.1's blur-then-unlock design:
// the backend only ever sends a bare count for anything beyond the one free
// match, never real data, so these have nothing to render but their own
// shape (varied bar widths/heights, varied factor-line counts).
const SKELETON_VARIANTS: { factorCount: number; titleWidth: string; hasLocation: boolean }[] = [
  { factorCount: 3, titleWidth: 'w-2/3', hasLocation: true },
  { factorCount: 2, titleWidth: 'w-1/2', hasLocation: false },
  { factorCount: 4, titleWidth: 'w-3/4', hasLocation: true },
  { factorCount: 1, titleWidth: 'w-5/12', hasLocation: true },
  { factorCount: 3, titleWidth: 'w-1/3', hasLocation: false },
];

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M10 1a4 4 0 00-4 4v2H5a2 2 0 00-2 2v7a2 2 0 002 2h10a2 2 0 002-2V9a2 2 0 00-2-2h-1V5a4 4 0 00-4-4zm2 6V5a2 2 0 10-4 0v2h4z"
        clipRule="evenodd"
      />
    </svg>
  );
}

// Each blurred card carries its own explicit "locked" label rather than
// looking like a bare loading skeleton — found live 2026-09-29 that an
// animate-pulse-only placeholder with 33+ of them reads as "still loading",
// not "intentionally hidden," which is exactly the confusion a real unlock
// pattern (Glassdoor's blurred salary rows, LinkedIn's blurred viewer list)
// avoids by always pairing the blur with a lock icon + short label. Also
// itself a click target straight to checkout, same as those references.
function BlurredMatchCard({ variant }: { variant: number }) {
  const lang = useLang();
  const shape = SKELETON_VARIANTS[variant % SKELETON_VARIANTS.length];
  const enabled = isTier1PurchaseEnabled();

  const content = (
    <>
      <div aria-hidden className="pointer-events-none select-none opacity-50 blur-[2.5px]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <div className="h-3 w-20 rounded-full bg-slate-200" />
            <div className={`h-4 ${shape.titleWidth} rounded-full bg-slate-200`} />
            {shape.hasLocation && <div className="h-3 w-1/3 rounded-full bg-slate-100" />}
          </div>
          <div className="h-6 w-20 shrink-0 rounded-full bg-slate-100" />
        </div>
        <div className="mt-4 space-y-2">
          {Array.from({ length: shape.factorCount }).map((_, index) => (
            <div
              key={index}
              className="h-3 rounded-full bg-slate-100"
              style={{ width: `${70 - index * 12}%` }}
            />
          ))}
        </div>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white/60">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/80 text-white">
          <LockIcon className="h-4 w-4" />
        </span>
        <span className="text-xs font-semibold text-slate-700">{MATCHES_MESSAGES[lang].unlockThis}</span>
      </div>
    </>
  );

  const className =
    'group relative block overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 transition hover:border-emerald-300';

  if (!enabled) {
    return <div className={className}>{content}</div>;
  }

  return (
    <a href={getTier1PaymentLink()} className={className} aria-label={MATCHES_MESSAGES[lang].unlockThis}>
      {content}
    </a>
  );
}


// The Free tier's contextual unlock line (2026-12-06, upsell study): sits
// exactly where the locked matches start — the point where Bronze's value
// is obvious — instead of relying on a block shown on every visit. Since
// docs/product/App-Review.md A5 (same day) only a few locked cards are drawn
// (LOCKED_CARDS_SHOWN); this line says how many more there are.
const LOCKED_CARDS_SHOWN = 3;

function LockedMatchesLine({ lockedInTab, totalMatchCount }: { lockedInTab: number; totalMatchCount: number }) {
  const lang = useLang();
  const m = MATCHES_MESSAGES[lang];
  if (lockedInTab === 0) {
    return null;
  }
  const notDrawn = Math.max(0, lockedInTab - LOCKED_CARDS_SHOWN);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-3xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
      <p className="flex items-center gap-2 text-slate-700">
        <LockIcon className="h-4 w-4 shrink-0 text-slate-500" />
        {notDrawn > 0 ? m.lockedMore(notDrawn) : lockedInTab === 1 ? m.lockedOne : m.lockedMany(lockedInTab)}
      </p>
      {isTier1PurchaseEnabled() && (
        <Link href={localizedHref('/plans/tier-1', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
          {m.unlockAll(totalMatchCount, TIER1_PRICE_EUR)}
        </Link>
      )}
    </div>
  );
}

// Client-only: Leaflet touches window/document, which breaks under Next's
// server render even inside an already-'use client' page — the standard
// fix is a dynamic import with ssr:false. Superseded the earlier flat
// badge-list design (2026-09-29) after the founder asked for a real map.
const GermanyMatchesMap = dynamic(
  () => import('@/components/germany-matches-map').then((mod) => mod.GermanyMatchesMap),
  { ssr: false, loading: () => <GermanyMatchesMapLoading /> }
);

const FIT_STYLES: Record<string, string> = {
  'Strong fit': 'bg-emerald-50 text-emerald-700',
  'Possible fit': 'bg-amber-50 text-amber-700',
  'Limited fit': 'bg-slate-100 text-slate-600',
};

// Dates: formatMonthYear/formatFullDate (lib/i18n/messages/matches.ts) —
// yyyy-MM-dd strings from the backend's DateOnly fields, with timeZone:
// 'UTC' pinning the parsed date to the date it actually names, not whatever
// the viewer's local offset happens to shift midnight UTC to (a real
// off-by-one-day risk otherwise, e.g. a US-evening viewer seeing the day
// before).

// The fit label ("Strong fit") and path name in the page's language.
function fitText(label: string, lang: Lang): string {
  return lang === 'ar' ? (ENGINE_TEXT_AR[label] ?? label) : label;
}

function pathText(path: MatchResult['path'], lang: Lang): string {
  return MATCHES_MESSAGES[lang].path[path] ?? path;
}

// "New" highlight (point 12 of the 2026-10-04 UI/UX hardening pass) — based
// on reviewedAt (when it became visible to users), not createdAt (when it
// was first synced, possibly while still Pending) — see MatchResult's own
// comment on the backend for why that distinction matters. 7 days is a
// judgment call, not researched further than "roughly a week of browsing
// feels current" — easy to retune later if it doesn't hold up in practice.
const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function isNewMatch(match: MatchResult): boolean {
  if (!match.reviewedAt) return false;
  return Date.now() - new Date(match.reviewedAt).getTime() < NEW_WINDOW_MS;
}

// A single select, not filter chips — the founder's own preference: these
// are mutually exclusive views, which a select models more honestly than
// combinable chips. Widened 2026-12-04 (docs/engineering/studies/Match-Activity-Study.md §6) into
// groups with counts. The default, "All open", leaves out matches the user
// hid (Not interested) and closed outcomes — both stay one choice away.
type StatusFilter =
  | 'Open'
  | 'New'
  | 'Undecided'
  | 'Saved'
  | 'Applied'
  | 'Interview'
  | 'Offer'
  | 'Rejected'
  | 'NoResponse'
  | 'Withdrawn'
  | 'CvRequested'
  | 'Hidden'
  | 'Everything';

const STATUS_FILTER_GROUPS: { group: 'toLookAt' | 'inProgress' | 'closed' | 'other' | null; options: StatusFilter[] }[] = [
  { group: null, options: ['Open'] },
  { group: 'toLookAt', options: ['New', 'Undecided', 'Saved'] },
  { group: 'inProgress', options: ['Applied', 'Interview'] },
  { group: 'closed', options: ['Offer', 'Rejected', 'NoResponse', 'Withdrawn'] },
  { group: 'other', options: ['CvRequested', 'Hidden', 'Everything'] },
];

function matchesFilter(
  match: MatchResult,
  statusFilter: StatusFilter,
  activity: MatchActivity | undefined,
  hasCvRequest: boolean
): boolean {
  const status = activity?.status;
  switch (statusFilter) {
    case 'Open':
      return status !== 'NotInterested' && !isClosed(status);
    case 'New':
      return isNewMatch(match) && status !== 'NotInterested';
    case 'Undecided':
      return status === undefined;
    case 'Saved':
    case 'Applied':
    case 'Interview':
    case 'Offer':
    case 'Rejected':
    case 'NoResponse':
    case 'Withdrawn':
      return status === statusFilter;
    case 'CvRequested':
      return hasCvRequest;
    case 'Hidden':
      return status === 'NotInterested';
    case 'Everything':
      return true;
  }
}

// "Request a CV" is server-side gated to Tier2+ (CvRequestsEndpoints.cs) —
// a Free or Tier1 user filtering by "CV requested" will always, correctly,
// see nothing, since they can never have one. Found live 2026-11-06: that
// showed the same generic "No matching opportunities yet — check back
// soon" text as a genuinely-empty result, which reads as a data problem
// rather than a tier limitation. The filter option itself stays in the
// dropdown (removing it would just raise "why did this option disappear"
// instead) — only the empty-state message changes to explain why, with a
// direct link to upgrade.
function canRequestCv(effectiveTier: EffectiveTier): boolean {
  return effectiveTier === 'Tier2' || effectiveTier === 'Tier3';
}

function cvRequestedEmptyMessage(lang: Lang): ReactNode {
  const m = MATCHES_MESSAGES[lang];
  return (
    <>
      {m.cvSilverOnly}{' '}
      <Link href={localizedHref('/plans/tier-2', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
        {m.upgradeToSilver}
      </Link>
    </>
  );
}

// Added 2026-11-29 (founder's own call) — found a real gap in the journey:
// the only mention anywhere on this page that uploaded documents improve
// match accuracy was buried inside the small "ⓘ" info popover next to the
// page title (easy to miss, click-to-open). Document upload is free for
// every tier (CLAUDE.md's "Tier 1's deliverable wasn't quantified" entry),
// so this sits right after the paid "Upgrade options" row in both tier
// branches below — a free way to improve results, immediately following
// the paid ones, not instead of them. Links straight to the Documents
// section on /account (`id="documents"`, account/page.tsx) rather than
// just the bare page, so it doesn't drop someone at the top of a long page
// they then have to scroll through themselves.
function DocumentUploadNudge() {
  const lang = useLang();
  const m = MATCHES_MESSAGES[lang];
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5">
      <div>
        <p className="text-sm font-semibold text-slate-900">{m.nudgeTitle}</p>
        <p className="mt-1 text-xs text-slate-500">{m.nudgeBody}</p>
      </div>
      <Link
        href={localizedHref('/account/documents', lang)}
        className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
      >
        {m.uploadDocuments}
      </Link>
    </div>
  );
}

// Filters by the selected status, then sorts by status: undecided first
// (the founder's original ask — "show first things the user did not apply
// to"), then saved, in progress, closed, hidden. A stable sort, so the
// backend's own fit-score order is kept within each group. `pinned` holds
// matches the user just acted on, mapped to the sort rank they had before:
// they stay visible under the current filter and in the same place (showing
// their new state) instead of vanishing or jumping to the bottom mid-click —
// e.g. marking one "Not interested" would otherwise drop it out of "All
// open", or past the "Show more" button. Cleared when the filter changes.
function filterAndSortMatches(
  matches: MatchResult[],
  statusFilter: StatusFilter,
  cvRequestsByOpportunity: Record<string, CvRequest>,
  matchActivityByOpportunity: Record<string, MatchActivity>,
  pinned: ReadonlyMap<string, number> = new Map()
): MatchResult[] {
  return matches
    .filter(
      (match) =>
        pinned.has(match.opportunityId) ||
        matchesFilter(
          match,
          statusFilter,
          matchActivityByOpportunity[match.opportunityId],
          Boolean(cvRequestsByOpportunity[match.opportunityId])
        )
    )
    .map((match, index) => ({ match, index }))
    .sort((a, b) => {
      const rank = (match: MatchResult) =>
        pinned.get(match.opportunityId) ??
        statusSortRank(matchActivityByOpportunity[match.opportunityId]?.status);
      return rank(a.match) - rank(b.match) || a.index - b.index;
    })
    .map(({ match }) => match);
}

function countForFilter(
  matches: MatchResult[],
  statusFilter: StatusFilter,
  cvRequestsByOpportunity: Record<string, CvRequest>,
  matchActivityByOpportunity: Record<string, MatchActivity>
): number {
  return matches.filter((match) =>
    matchesFilter(
      match,
      statusFilter,
      matchActivityByOpportunity[match.opportunityId],
      Boolean(cvRequestsByOpportunity[match.opportunityId])
    )
  ).length;
}

// A user's own "applied"/"CV requested" history for an opportunity that has
// since been archived (no longer live from its original source) — these
// never appear in state.matches (the backend's /matches only ever returns
// Approved opportunities), so they need their own display path built from
// the snapshot fields on MatchActivity/CvRequest, not a live join. Keyed by
// opportunityId so an opportunity with both an applied-marker and a CV
// request shows as one merged card, not two.
interface ArchivedHistoryItem {
  opportunityId: string;
  title: string;
  provider: string;
  path: MatchResult['path'] | null;
  activity: MatchActivity | null;
  cvRequestStatus: CvRequestStatus | null;
}

function buildArchivedHistory(
  matchActivity: MatchActivity[],
  cvRequests: CvRequest[]
): ArchivedHistoryItem[] {
  const items = new Map<string, ArchivedHistoryItem>();

  // Hidden (Not interested) matches aren't worth keeping as history here.
  matchActivity
    .filter((activity) => activity.isArchived && activity.status !== 'NotInterested')
    .forEach((activity) => {
      items.set(activity.opportunityId, {
        opportunityId: activity.opportunityId,
        title: activity.opportunityTitle,
        provider: activity.opportunityProvider,
        path: activity.opportunityPath,
        activity,
        cvRequestStatus: null,
      });
    });

  cvRequests
    .filter((request) => request.isArchived)
    .forEach((request) => {
      const existing = items.get(request.opportunityId);
      if (existing) {
        existing.cvRequestStatus = request.status;
      } else {
        items.set(request.opportunityId, {
          opportunityId: request.opportunityId,
          title: request.opportunityTitle,
          provider: request.opportunityProvider,
          path: null,
          activity: null,
          cvRequestStatus: request.status,
        });
      }
    });

  return Array.from(items.values());
}

function ArchivedHistoryCard({ item }: { item: ArchivedHistoryItem }) {
  const lang = useLang();
  const m = MATCHES_MESSAGES[lang];
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {item.path && (
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              {pathText(item.path, lang)}
            </p>
          )}
          <h3 className="mt-1 text-base font-semibold text-slate-700"><bdi>{item.title}</bdi></h3>
          <p className="mt-1 text-sm text-slate-500"><bdi>{item.provider}</bdi></p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
          {m.noLongerAvailable}
        </span>
      </div>
      {(item.activity || item.cvRequestStatus) && (
        <p className="mt-3 text-xs text-slate-500">
          {item.activity && m.yourStatus(matchStatusLabel(item.activity.status, item.path, lang))}
          {item.activity?.appliedAt &&
            isAfterApplying(item.activity.status) &&
            m.appliedOn(formatFullDate(item.activity.appliedAt, lang))}
          {item.cvRequestStatus && m.cvRequestStatus(lang === 'ar' ? m.cvStatus[item.cvRequestStatus] : item.cvRequestStatus)}
        </p>
      )}
    </div>
  );
}

// Shown below the live, scored matches — this is history, not a current
// result, so it's deliberately a separate, visually quieter section rather
// than mixed into the ranked list above.
function ArchivedHistorySection({ items }: { items: ArchivedHistoryItem[] }) {
  const m = MATCHES_MESSAGES[useLang()];
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          {m.noLongerAvailable}
        </p>
        <p className="mt-1 text-xs text-slate-500">{m.archivedNote}</p>
      </div>
      {items.map((item) => (
        <ArchivedHistoryCard key={item.opportunityId} item={item} />
      ))}
    </div>
  );
}

// Real Opportunity fields (tuition/compensation/dates/description/source),
// gracefully omitted rather than shown as an empty placeholder wherever
// real data doesn't have them (especially common on Bundesagentur-synced
// Ausbildung rows) — same discipline as /account's ProfileSection/
// VerifiedSection. Built 2026-09-29 so the one free match actually gives
// enough concrete detail to be worth unlocking the rest for.
function buildMatchDetails(match: MatchResult, lang: Lang): string[] {
  const m = MATCHES_MESSAGES[lang];
  const details: string[] = [];

  if (match.path === 'Ausbildung' && match.monthlyCompensationEur !== null) {
    details.push(m.perMonth(match.monthlyCompensationEur));
  }

  if (match.path === 'University') {
    if (match.tuitionFeeEur === 0) {
      details.push(m.tuitionFree);
    } else if (match.tuitionFeeEur !== null) {
      details.push(m.tuition(match.tuitionFeeEur));
    }
  }

  // G9: a passed start date gets its own note under the chips instead.
  if (match.startDate && !hasStartDatePassed(match.startDate)) {
    details.push(m.starts(formatMonthYear(match.startDate, lang)));
  }

  if (match.applicationDeadline) {
    details.push(m.applyBy(formatFullDate(match.applicationDeadline, lang)));
  }

  return details;
}

// The paid "Get help applying" offer (built 2026-09-12) — see
// docs/product/Monetization-Strategy.md §4/§4.4. Deliberately collapsed behind a plain-
// text toggle rather than a modal (no modal component exists elsewhere in
// this codebase; an inline expand/collapse matches the existing pattern
// used for e.g. the document-correction banner on /account). Free match
// info (title/provider/location/fit) is never touched by this — the offer
// is for hands-on help with a specific application, not access to the
// match itself. The "apply directly, this is optional" line right in the
// expanded copy is deliberate, not boilerplate: hiding that a free path
// exists would be exactly the kind of dark pattern docs/product/Plan.md §5's
// "radical transparency" positioning exists to rule out.
function ApplicationHelpOffer({ match }: { match: MatchResult }) {
  const m = MATCHES_MESSAGES[useLang()];
  const [expanded, setExpanded] = useState(false);

  if (!isApplicationHelpEnabled()) {
    return null;
  }

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="mt-4 border-t border-slate-100 pt-4 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
      >
        {m.helpOpen}
      </button>
    );
  }

  return (
    <div className="mt-4 rounded-2xl bg-emerald-50/60 p-4">
      <p className="text-sm font-semibold text-emerald-900">
        {m.helpIncluded(APPLICATION_HELP_PRICE_EUR)}
      </p>
      <ul className="mt-2 space-y-1 text-sm text-emerald-800">
        {m.helpBullets.map((bullet) => (
          <li key={bullet}>• {bullet}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <a
          href={buildApplicationHelpLink(match.opportunityId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center rounded-full bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-600"
        >
          {m.helpContinue(APPLICATION_HELP_PRICE_EUR)}
        </a>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          {m.notNow}
        </button>
      </div>
      {/* A single interpolated string, not mixed JSX text nodes split
          across lines — the latter hits a real JSX whitespace-collapsing
          gotcha where React trims the leading space off a text segment
          that starts a new physical line right after an expression,
          silently swallowing the space between {match.provider} and the
          word that follows (found live during verification: rendered as
          "GmbHon" instead of "GmbH on"). */}
      <p className="mt-2 text-xs text-slate-500">
        {m.helpDirect(match.provider)}
      </p>
    </div>
  );
}

// CV request status labels: MATCHES_MESSAGES.cvStatus.

// Tier2+'s per-match "request a CV" action (docs/engineering/architecture/README.md's "Tier 2
// services" build order, step 3) — tied to this specific opportunity, not a
// generic request, since a tailored CV needs the match's own requirements.
// Server-side Tier2+-gated (POST /cv-requests), not just hidden here — this
// early return is a UX nicety, not the actual access control.
function CvRequestAction({
  match,
  effectiveTier,
  existingRequest,
  onRequested,
}: {
  match: MatchResult;
  effectiveTier: EffectiveTier;
  existingRequest: CvRequest | undefined;
  onRequested: (request: CvRequest) => void;
}) {
  const lang = useLang();
  const m = MATCHES_MESSAGES[lang];
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (effectiveTier !== 'Tier2' && effectiveTier !== 'Tier3') {
    // Contextual upsell (2026-12-06): the offer sits where the feature
    // would be, instead of in a block shown on every visit.
    if (!isTier2PurchaseEnabled()) return null;
    return (
      <p className="mt-4 text-xs text-slate-500">
        {m.cvUpsell}{' '}
        <Link href={localizedHref('/plans/tier-2', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
          {m.cvUpsellLink(getTier2PriceEur(effectiveTier))}
        </Link>
      </p>
    );
  }

  if (existingRequest) {
    return (
      <p className="mt-4 text-xs font-semibold text-emerald-700">
        ✓ {m.cvStatus[existingRequest.status]}
      </p>
    );
  }

  const handleRequest = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const request = await requestCv(match.opportunityId);
      onRequested(request);
    } catch (err) {
      setError(err instanceof Error ? err.message : m.cvRequestFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleRequest}
        disabled={submitting}
        className="rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? m.cvRequesting : m.cvRequest}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function MatchCard({
  match,
  effectiveTier,
  cvRequest,
  onCvRequested,
  matchActivity,
  onMatchActivityChanged,
}: {
  match: MatchResult;
  effectiveTier: EffectiveTier;
  cvRequest: CvRequest | undefined;
  onCvRequested: (request: CvRequest) => void;
  matchActivity: MatchActivity | undefined;
  onMatchActivityChanged: (opportunityId: string, activity: MatchActivity | null) => void;
}) {
  const lang = useLang();
  const m = MATCHES_MESSAGES[lang];
  const details = buildMatchDetails(match, lang);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            {pathText(match.path, lang)}
          </p>
          {/* <bdi>: listing text is German or English as published; on the
            Arabic page it keeps its own word order (brackets, "(m/w/d)"). */}
          <h2 className="mt-1 text-base font-semibold text-slate-950">
            <bdi>{match.title}</bdi>
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <bdi>{match.provider}</bdi>
            {match.location ? ' — ' : ''}
            {match.location && <bdi>{match.location}</bdi>}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {isNewMatch(match) && (
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              {m.newBadge}
            </span>
          )}
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${FIT_STYLES[match.fitLabel] ?? 'bg-slate-100 text-slate-600'}`}
          >
            {fitText(match.fitLabel, lang)}
          </span>
        </div>
      </div>

      {details.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {details.map((detail) => (
            <span
              key={detail}
              className="rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
            >
              {detail}
            </span>
          ))}
        </div>
      )}

      {match.startDate && hasStartDatePassed(match.startDate) && (
        <p
          className="mt-3 rounded-2xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800"
          data-testid="match-start-passed"
        >
          <span className="font-semibold">{m.startPassed(formatMonthYear(match.startDate, lang))}</span>{' '}
          {m.passedStartNote}
        </p>
      )}

      {match.description && (
        <p className="mt-3 text-sm leading-6 text-slate-600">
          <bdi>{match.description}</bdi>
        </p>
      )}

      {match.factors.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {match.factors.map((factor) => (
            <li
              key={factor.label}
              className={`text-sm ${factor.positive ? 'text-emerald-700' : 'text-slate-500'}`}
            >
              {factor.positive ? '✓ ' : '– '}
              {matchFactorText(factor.label, lang)}
            </li>
          ))}
        </ul>
      )}

      {match.languageGaps && match.languageGaps.length > 0 && (
        <div className="mt-4">
          <LanguagePath
            context="listing"
            lang={lang}
            gaps={match.languageGaps.map((gap) => ({
              language: gap.language,
              required: gap.required,
              yours: gap.yourLevel,
            }))}
          />
        </div>
      )}

      {match.isDualStudy && (
        <p className="mt-3 text-xs text-slate-500">
          {m.dualStudy}
        </p>
      )}

      {match.relatedOccupationField && (
        <p className="mt-3 text-xs text-slate-500">
          {m.relatedField(
            occupationFieldName(match.relatedOccupationField, occupationFieldLabel(match.relatedOccupationField), lang),
          )}
        </p>
      )}

      {match.rankingNote && (
        <p className="mt-3 text-xs text-slate-500">↓ {rankingNoteText(match.rankingNote, lang)}</p>
      )}

      {match.sourceUrl && (
        <a
          href={match.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          // onAuxClick covers a middle-click "open in new tab" too.
          onClick={() => recordOpenedSource(match.opportunityId)}
          onAuxClick={(e) => e.button === 1 && recordOpenedSource(match.opportunityId)}
          className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          {m.viewOfficial}
        </a>
      )}

      <ApplicationHelpOffer match={match} />
      <CvRequestAction
        match={match}
        effectiveTier={effectiveTier}
        existingRequest={cvRequest}
        onRequested={onCvRequested}
      />
      <MatchStatusAction
        opportunityId={match.opportunityId}
        path={match.path}
        activity={matchActivity}
        onChanged={onMatchActivityChanged}
      />
    </div>
  );
}

// Split by path (built 2026-09-09) — was one flat list across both real
// paths; sectioning makes each path's own count/empty-state visible
// instead of a single blended total.
//
// Paginated in batches (found live 2026-11-09) — a Tier2+ user with a real
// 30+-match batch got every card fully expanded at once, each one ~400px
// with its always-visible fit-reasoning bullets, for a single-section
// scroll in the tens of thousands of pixels. `visibleCount` resets to the
// first batch whenever the caller gives this a fresh `key` (the page does
// this on `statusFilter` changes) — switching paths already remounts this
// component entirely via the `activeTab === ...` branches it's called from.
const MATCHES_PER_BATCH = 8;

// Under the default "All open" view: says how many matches the user hid or
// closed, with a one-tap way back to them (docs/engineering/studies/Match-Activity-Study.md §9,
// decision 2 — hidden matches never come back on their own, but they're
// never out of reach either).
function OutOfViewNote({
  statusFilter,
  hiddenCount,
  closedCount,
  onShow,
}: {
  statusFilter: StatusFilter;
  hiddenCount: number;
  closedCount: number;
  onShow: (filter: StatusFilter) => void;
}) {
  const m = MATCHES_MESSAGES[useLang()];
  if (statusFilter !== 'Open' || (hiddenCount === 0 && closedCount === 0)) {
    return null;
  }

  const linkClass = 'font-semibold text-slate-600 underline underline-offset-2 hover:text-slate-900';
  return (
    <p className="mt-4 text-center text-xs text-slate-500">
      {hiddenCount > 0 && (
        <>
          {m.hiddenCount(hiddenCount)}{' '}
          <button type="button" onClick={() => onShow('Hidden')} className={linkClass}>
            {m.showHidden}
          </button>
        </>
      )}
      {hiddenCount > 0 && closedCount > 0 && ' · '}
      {closedCount > 0 && (
        <>
          {m.closedCount(closedCount)}{' '}
          <button type="button" onClick={() => onShow('Everything')} className={linkClass}>
            {m.showAll}
          </button>
        </>
      )}
    </p>
  );
}

function MatchSection({
  matches,
  emptyMessage,
  effectiveTier,
  cvRequestsByOpportunity,
  onCvRequested,
  matchActivityByOpportunity,
  onMatchActivityChanged,
}: {
  matches: MatchResult[];
  emptyMessage: ReactNode;
  effectiveTier: EffectiveTier;
  cvRequestsByOpportunity: Record<string, CvRequest>;
  onCvRequested: (request: CvRequest) => void;
  matchActivityByOpportunity: Record<string, MatchActivity>;
  onMatchActivityChanged: (opportunityId: string, activity: MatchActivity | null) => void;
}) {
  const m = MATCHES_MESSAGES[useLang()];
  const [visibleCount, setVisibleCount] = useState(MATCHES_PER_BATCH);
  const visibleMatches = matches.slice(0, visibleCount);
  const remaining = matches.length - visibleMatches.length;

  return (
    <div className="space-y-4">
      {matches.length === 0 && (
        <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
          {emptyMessage ?? m.zeroFound}
        </p>
      )}
      {visibleMatches.map((match) => (
        <MatchCard
          key={match.opportunityId}
          match={match}
          effectiveTier={effectiveTier}
          cvRequest={cvRequestsByOpportunity[match.opportunityId]}
          onCvRequested={onCvRequested}
          matchActivity={matchActivityByOpportunity[match.opportunityId]}
          onMatchActivityChanged={onMatchActivityChanged}
        />
      ))}
      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + MATCHES_PER_BATCH)}
          className="w-full rounded-3xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          {m.showMore(Math.min(remaining, MATCHES_PER_BATCH), remaining)}
        </button>
      )}
    </div>
  );
}

// 'Work' removed as a tab entirely (found live 2026-11-09) — it always
// showed a bare "Work (0)" with no backing data or matching logic at all
// (Opportunity's own path type doesn't even have an Employment value),
// which read as "no listings right now" rather than "this doesn't exist
// yet," and on mobile it was also the tab most likely to collide with the
// floating contact button (see that fix above). Jobs/employment matching
// is explicitly out of scope for now per CLAUDE.md — re-add a real tab if
// and when that ever changes, rather than keeping a permanently-empty one
// around as a placeholder.
type MatchTab = 'Ausbildung' | 'University';
const MATCH_TABS: MatchTab[] = ['Ausbildung', 'University'];

// Tab navigation between the three sections (added 2026-09-09, on top of
// the same-day sectioning above) — with a real Ausbildung batch running
// 25-30+ matches deep, showing all three sections stacked made for a very
// long scroll; tabs let the user jump straight to the one they care about
// instead. Backed by a `?section=` URL search param, not local state, so a
// link straight to e.g. "University matches" is bookmarkable/shareable —
// same pattern as the admin opportunities page's own status filter tabs.
// Without ?section= the page opens on `defaultTab` — the user's desired
// path when it has matches (backend MatchingEndpoints.DefaultSection) — so
// every tab link names its section explicitly.
function SectionTabs({ counts, defaultTab }: { counts: Record<MatchTab, number>; defaultTab: MatchTab }) {
  const lang = useLang();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get('section') as MatchTab | null) ?? defaultTab;

  return (
    <div className="flex gap-2">
      {MATCH_TABS.map((tab) => {
        const active = tab === activeTab;
        const href = `${pathname}?section=${tab}`;
        return (
          <Link
            key={tab}
            href={href}
            scroll={false}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              active ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {pathText(tab, lang)} ({counts[tab]})
          </Link>
        );
      })}
    </div>
  );
}

// Round 9: replaces the old eyebrow label + "Matching opportunities" h1 +
// count pill + always-visible disclaimer paragraph with a single compact
// "Your matches: N" line and this small info button — the disclaimer text
// is unchanged, just moved into a click-to-open popover instead of being
// shown unconditionally. Click-outside-to-close mirrors AccountMenu's
// existing pattern (account/page.tsx) rather than inventing a new one.
// The popover anchors to the wider row this button sits in (matches/page.tsx
// gives that row `relative`), not to this small button itself — found live
// on mobile: anchoring `inset-s-0` to just the button (which sits well into the
// row, after "Your matches: 35") pushed the popover's right edge past the
// viewport. The row starts near the page's actual left padding, so anchoring
// there instead gives it the full content width to work with, not just
// whatever's left of the button specifically.
function MatchesInfoButton() {
  const m = MATCHES_MESSAGES[useLang()];
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={m.infoLabel}
        className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
      >
        <Info className="h-5 w-5" aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={popoverRef}
          className="absolute inset-s-0 inset-e-0 top-full z-10 mt-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600 shadow-[0_24px_80px_rgba(15,23,42,0.12)] sm:inset-s-0 sm:inset-e-auto sm:w-80"
        >
          {m.info}
        </div>
      )}
    </>
  );
}

function MatchesPageContent() {
  const lang = useLang();
  const m = MATCHES_MESSAGES[lang];
  const [state, setState] = useState<PageState>({ status: 'loading' });
  const [statusFilter, setStatusFilterState] = useState<StatusFilter>('Open');
  // Matches acted on since the filter last changed — kept visible so a card
  // doesn't vanish the moment its status leaves the current filter.
  const [pinned, setPinned] = useState<ReadonlyMap<string, number>>(new Map());
  // The user's own funnel (step 4). Best-effort, like the other secondary
  // fetches: a failure just means the card doesn't show.
  const [funnel, setFunnel] = useState<MatchFunnel | null>(null);
  // Suggestions from the same history (step 5), refreshed together.
  const [insights, setInsights] = useState<MatchInsight[]>([]);
  const refreshFunnel = () => {
    fetchMyMatchFunnel()
      .then(setFunnel)
      .catch(() => {});
    fetchMyMatchInsights()
      .then(setInsights)
      .catch(() => {});
  };
  const setStatusFilter = (next: StatusFilter) => {
    setStatusFilterState(next);
    setPinned(new Map());
  };
  const searchParams = useSearchParams();
  const activeTab =
    (searchParams.get('section') as MatchTab | null) ??
    (state.status === 'loaded' ? state.defaultSection : 'Ausbildung');

  useEffect(() => {
    let cancelled = false;

    // hasProfile is fetched alongside the matches themselves so the empty
    // state (0 matches) can tell apart two very different situations: a
    // real profile that genuinely has no current fit ("check back soon" is
    // honest advice there) vs. an account with no self-reported profile at
    // all — e.g. one that signed up and went straight to uploading
    // documents without the assessment, a real path since the 2026-08-28
    // "sign up from anywhere" reframe (see CLAUDE.md's Sign-up UX entry).
    // For that second case, no amount of new opportunity data will ever
    // produce a match — OccupationField (the primary hard filter) has no
    // Verified* equivalent — so "check back soon" is actively misleading;
    // only completing the assessment fixes it. Found live 2026-08-30 on a
    // real account in exactly this state.
    // listMyCvRequests() is fetched separately, not folded into the
    // Promise.all below — found live (2026-10-01): bundling it meant a
    // failure there (e.g. a backend not yet restarted to pick up the new
    // route) took down the entire matches page with a generic error, even
    // though this is purely an enhancement to one button per card. Same
    // "best-effort secondary fetch, never blocks the primary load" pattern
    // account/page.tsx already uses for loadDocuments/loadMessages — a
    // failure here just means the CV-request buttons start from a blank
    // slate, not a broken page.
    Promise.all([fetchMyMatches(), getCurrentUser()])
      .then(([matchesResponse, user]) => {
        if (!cancelled) {
          setState({
            status: 'loaded',
            matches: matchesResponse.matches,
            blurredCount: matchesResponse.blurredCount,
            effectiveTier: matchesResponse.effectiveTier,
            tierExpiresAt: matchesResponse.tierExpiresAt,
            lapsedTier: matchesResponse.lapsedTier,
            lapsedTierExpiresAt: matchesResponse.lapsedTierExpiresAt,
            trialEndsAt: matchesResponse.trialEndsAt ?? null,
            newSinceTrialCount: matchesResponse.newSinceTrialCount ?? null,
            occupationField: matchesResponse.occupationField ?? null,
            fieldListingCount: matchesResponse.fieldListingCount ?? null,
            hasProfile: user?.hasProfile ?? false,
            stateBreakdown: matchesResponse.stateBreakdown,
            pathBreakdown: matchesResponse.pathBreakdown,
            defaultSection: matchesResponse.defaultSection,
            cvRequests: [],
            matchActivity: [],
          });
          listMyCvRequests()
            .then((cvRequests) => {
              if (!cancelled) {
                setState((current) => (current.status === 'loaded' ? { ...current, cvRequests } : current));
              }
            })
            .catch(() => {
              // Non-critical — the page already loaded; CV-request buttons
              // just start unrequested instead of reflecting prior state.
            });
          // Same non-blocking, independently-caught pattern as the
          // CV-requests fetch above — a failure here just means the
          // "mark as applied" buttons start unmarked instead of reflecting
          // prior state, not a broken page.
          refreshFunnel();
          listMyMatchActivity()
            .then((matchActivity) => {
              if (!cancelled) {
                setState((current) => (current.status === 'loaded' ? { ...current, matchActivity } : current));
              }
            })
            .catch(() => {
              // Non-critical — see comment above.
            });
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setState({
          status: error instanceof NotSignedInError ? 'not-signed-in' : 'error',
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCvRequested = (request: CvRequest) => {
    setState((current) => {
      if (current.status !== 'loaded') return current;
      const withoutDuplicate = current.cvRequests.filter((r) => r.opportunityId !== request.opportunityId);
      return { ...current, cvRequests: [...withoutDuplicate, request] };
    });
  };

  const handleMatchActivityChanged = (opportunityId: string, activity: MatchActivity | null) => {
    refreshFunnel();
    setPinned((current) => {
      if (current.has(opportunityId) || state.status !== 'loaded') return current;
      const previous = state.matchActivity.find((a) => a.opportunityId === opportunityId)?.status;
      return new Map(current).set(opportunityId, statusSortRank(previous));
    });
    setState((current) => {
      if (current.status !== 'loaded') return current;
      const withoutExisting = current.matchActivity.filter((a) => a.opportunityId !== opportunityId);
      return {
        ...current,
        matchActivity: activity ? [...withoutExisting, activity] : withoutExisting,
      };
    });
  };

  const cvRequestsByOpportunity: Record<string, CvRequest> =
    state.status === 'loaded'
      ? Object.fromEntries(state.cvRequests.map((request) => [request.opportunityId, request]))
      : {};

  const matchActivityByOpportunity: Record<string, MatchActivity> =
    state.status === 'loaded'
      ? Object.fromEntries(state.matchActivity.map((activity) => [activity.opportunityId, activity]))
      : {};

  const activeTabMatches: MatchResult[] =
    state.status === 'loaded' ? state.matches.filter((match) => match.path === activeTab) : [];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      {/* At least a full screen tall (page speed, §1.6 item 7): the footer
        starts below the fold instead of being pushed off the screen as the
        matches and their cards load in stages (measured: a 0.6 layout shift). */}
      <section className="mx-auto min-h-screen w-full max-w-2xl px-4 py-16 sm:px-6">
        <div className="relative flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-slate-950 sm:text-3xl">
            {state.status === 'loaded' ? m.titleCount(state.matches.length + state.blurredCount) : m.title}
          </h1>
          <MatchesInfoButton />
        </div>

        <div className="mt-8 space-y-4">
          {state.status === 'loading' && (
            <p className="text-sm text-slate-500">{m.loading}</p>
          )}

          {state.status === 'not-signed-in' && (
            <div className="rounded-4xl border border-slate-200 bg-white p-8 text-center shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
              <p className="text-sm text-slate-600">{m.notSignedIn}</p>
              <Link
                href={localizedHref('/signin', lang)}
                className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-emerald-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
              >
                {m.signIn}
              </Link>
            </div>
          )}

          {state.status === 'error' && (
            <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              {m.loadError}
            </p>
          )}

          {state.status === 'loaded' && state.matches.length === 0 && !state.hasProfile && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-5">
              <p className="text-sm font-semibold text-amber-900">{m.noProfileTitle}</p>
              <p className="mt-1 text-sm leading-6 text-amber-800">{m.noProfileBody}</p>
              <Link
                href={localizedHref('/assessment', lang)}
                className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-amber-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                {m.takeAssessment}
              </Link>
            </div>
          )}

          {/* Free tier (changed 2026-11-01): one real match PER PATH
              (University + Ausbildung) instead of one overall, plus the
              same path-count tabs paid tiers already have — backed by real
              pathBreakdown totals, not real listing detail, so this is
              safe to show pre-unlock (same "aggregate counts only" rule
              stateBreakdown already follows). Closes two real gaps found
              live: (1) a Free user had no way to see the University-vs-
              Ausbildung split at all, only one combined blurred count; (2)
              a single overall top match could sit frozen on the same
              listing across unrelated profile edits whenever that listing
              happened to outscore everything else — two slots instead of
              one makes an edit roughly twice as likely to visibly change
              something, on top of the ranking fix in MatchingService.cs
              that addresses the frozen-result problem more directly. */}
          {/* G3 recognition note: about the user's own qualification, not a
              listing, so once per page and for every tier — also when there
              are no matches yet. Renders nothing unless the field is a
              regulated health profession. */}
          {state.status === 'loaded' && state.hasProfile && (
            <RecognitionNote occupationField={state.occupationField} className="mb-6" lang={lang} />
          )}
          {/* G11 career outlook: same rule, collapsed here; renders nothing
              for a field without curated data. */}
          {state.status === 'loaded' && state.hasProfile && (
            <CareerOutlookCard
              occupationField={state.occupationField}
              listingCount={state.fieldListingCount}
              className="mb-6"
              lang={lang}
            />
          )}

          {/* G12: link to the timeline and cost calculator. */}
          {state.status === 'loaded' && state.hasProfile && (
            <p className="mb-6 text-sm text-slate-700">
              <Link href={localizedHref('/my-plan', lang)} className="font-semibold text-emerald-700 underline underline-offset-2" data-testid="my-plan-link">
                {m.myPlan}
              </Link>
              {m.myPlanText}{' '}
              <Link href={localizedHref('/interview-guide', lang)} className="font-semibold text-emerald-700 underline underline-offset-2" data-testid="interview-guide-link">
                {m.interviewGuide}
              </Link>{' '}
              {m.or}{' '}
              <Link href={localizedHref('/interview-practice', lang)} className="font-semibold text-emerald-700 underline underline-offset-2" data-testid="interview-practice-link">
                {m.practise}
              </Link>
              .
            </p>
          )}

          {state.status === 'loaded' && state.hasProfile && state.effectiveTier === 'Free' && (
            <>
              {state.matches.length === 0 && state.blurredCount === 0 ? (
                <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600" data-testid="no-matches-reason">
                  <NoMatchesReason occupationField={state.occupationField} fieldListingCount={state.fieldListingCount} />
                </p>
              ) : (
                <>
                  {/* Order changed 2026-12-06 (docs/product/App-Review.md A5): the Free
                    page on a phone was ~7,300px — map, three tall upgrade
                    cards and a nudge before the one real match, then a
                    locked card for every hidden match. Now: anything urgent,
                    then the real match, a few locked cards plus a count,
                    and only then the upgrade options, the document nudge
                    and the map. */}
                  <div className="space-y-4">
                    {/* B3 free trial: days left, or new matches since it ended. */}
                    <TrialStatus
                      effectiveTier={state.effectiveTier}
                      trialEndsAt={state.trialEndsAt}
                      newSinceTrialCount={state.newSinceTrialCount}
                      lang={lang}
                    />
                    {/* Phase 5 (docs/product/Monetization-Strategy.md §4.2e's in-app
                      expiry reminder) — the lapsed-tier branch only ever
                      applies while effectiveTier is Free, so this is the
                      one branch of /matches where it can actually render
                      (see access-status.tsx's own comment). */}
                    <AccessStatus
                      effectiveTier={state.effectiveTier}
                      tierExpiresAt={state.tierExpiresAt}
                      lapsedTier={state.lapsedTier}
                      lapsedTierExpiresAt={state.lapsedTierExpiresAt}
                    />
                    {/* A user's own Tier 3 case status (fixed 2026-11-09) —
                      never hidden behind a collapsible. */}
                    <Tier3RequestCard effectiveTier={state.effectiveTier} compact placement="standalone" lang={lang} />
                  </div>

                  {funnel && (
                    <div className="mt-6">
                      <MatchFunnelCard funnel={funnel} />
                    </div>
                  )}
                  <MatchInsightsCard insights={insights} className="mt-6" />

                  <div className="mt-6">
                    <SectionTabs
                    defaultTab={state.defaultSection}
                      counts={{
                        Ausbildung: state.pathBreakdown.find((p) => p.path === 'Ausbildung')?.count ?? 0,
                        University: state.pathBreakdown.find((p) => p.path === 'University')?.count ?? 0,
                      }}
                    />
                  </div>

                  <div className="mt-6 space-y-4">
                    {state.matches
                      .filter((match) => match.path === activeTab)
                      .map((match) => (
                        <MatchCard
                          key={match.opportunityId}
                          match={match}
                          effectiveTier={state.effectiveTier}
                          cvRequest={cvRequestsByOpportunity[match.opportunityId]}
                          onCvRequested={handleCvRequested}
                          matchActivity={matchActivityByOpportunity[match.opportunityId]}
                          onMatchActivityChanged={handleMatchActivityChanged}
                        />
                      ))}
                    {state.matches.filter((match) => match.path === activeTab).length === 0 &&
                      (state.pathBreakdown.find((p) => p.path === activeTab)?.count ?? 0) === 0 && (
                        <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                          {m.zeroFound}
                        </p>
                      )}
                    {Array.from({
                      length: Math.min(
                        LOCKED_CARDS_SHOWN,
                        Math.max(
                          0,
                          (state.pathBreakdown.find((p) => p.path === activeTab)?.count ?? 0) -
                            state.matches.filter((match) => match.path === activeTab).length
                        )
                      ),
                    }).map((_, index) => (
                      <BlurredMatchCard key={index} variant={index} />
                    ))}
                    <LockedMatchesLine
                      lockedInTab={Math.max(
                        0,
                        (state.pathBreakdown.find((p) => p.path === activeTab)?.count ?? 0) -
                          state.matches.filter((match) => match.path === activeTab).length
                      )}
                      totalMatchCount={state.blurredCount + state.matches.length}
                    />
                  </div>

                  <div className="mt-6 space-y-4">
                    {/* TierUpgradeOptions owns its own collapsible shell
                      (open in the first week or after a lapse, otherwise
                      one line — see its own comment). */}
                    <TierUpgradeOptions
                      effectiveTier={state.effectiveTier}
                      totalMatchCount={state.blurredCount + state.matches.length}
                      placement="matches"
                      lapsedTierExpiresAt={state.lapsedTierExpiresAt}
                    />
                    <DocumentUploadNudge />
                    {/* No placeholder when there is nothing to map: the map
                      renders nothing then, and the page would jump. */}
                    {state.stateBreakdown.length > 0 && <GermanyMatchesMap stateBreakdown={state.stateBreakdown} />}
                  </div>
                </>
              )}
              <ArchivedHistorySection
                items={buildArchivedHistory(state.matchActivity, state.cvRequests)}
              />
            </>
          )}

          {state.status === 'loaded' && state.hasProfile && state.effectiveTier !== 'Free' && (
            <>
              {state.stateBreakdown.length > 0 && (
                <div className="mb-6">
                  <GermanyMatchesMap stateBreakdown={state.stateBreakdown} />
                </div>
              )}

              <div className="mb-6 space-y-4">
                {/* Phase 5 (docs/product/Monetization-Strategy.md §4.2e's in-app expiry
                  reminder) — a Tier1/2 user mostly lives here, not on
                  /account, so the near/past-expiry banner needs to render
                  here too; renders nothing for Free/Tier3 or when not near
                  expiry (see access-status.tsx's own comment). */}
                <AccessStatus
                  effectiveTier={state.effectiveTier}
                  tierExpiresAt={state.tierExpiresAt}
                  lapsedTier={state.lapsedTier}
                  lapsedTierExpiresAt={state.lapsedTierExpiresAt}
                />
                {/* Outside the collapsible (fixed 2026-11-09, found by the
                  tier-journey study — docs/product/Monetization-Strategy.md §4.2b): a
                  user's own active Tier 3 case status (e.g. "we'll reach
                  out to schedule a conversation") was getting buried behind
                  this same collapsed accordion, confirmed live with a real
                  in-progress case. This 'standalone' instance only ever
                  renders that status, nothing else (found live 2026-11-27 —
                  see tier3-request.tsx's own comment for why the idle Gold
                  pitch moved into the collapsible below instead of sitting
                  here unconditionally). */}
                <Tier3RequestCard effectiveTier={state.effectiveTier} compact placement="standalone" lang={lang} />
                {/* No upgrade block for paying users here (2026-12-06,
                  upsell study): it showed on every visit. They upgrade from
                  the Plan tab, the "Upgrade →" link on /account, or the
                  contextual "Part of Silver" line on each match card. */}
                <DocumentUploadNudge />
              </div>

              {funnel && (
                <div className="mb-6">
                  <MatchFunnelCard funnel={funnel} />
                </div>
              )}
              <MatchInsightsCard insights={insights} className="mb-6" />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <SectionTabs
                    defaultTab={state.defaultSection}
                  counts={{
                    Ausbildung: state.matches.filter((match) => match.path === 'Ausbildung').length,
                    University: state.matches.filter((match) => match.path === 'University').length,
                  }}
                />
                <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  {m.show}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                    className="max-w-[13rem] rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
                  >
                    {STATUS_FILTER_GROUPS.map((group) => {
                      const options = group.options.map((option) => (
                        <option key={option} value={option}>
                          {m.filters[option]} (
                          {countForFilter(
                            activeTabMatches,
                            option,
                            cvRequestsByOpportunity,
                            matchActivityByOpportunity
                          )}
                          )
                        </option>
                      ));
                      return group.group ? (
                        <optgroup key={group.group} label={m.filterGroups[group.group]}>
                          {options}
                        </optgroup>
                      ) : (
                        options
                      );
                    })}
                  </select>
                </label>
              </div>

              <div id="match-list" className="mt-6 scroll-mt-24">
                <MatchSection
                  key={`${activeTab}-${statusFilter}`}
                  matches={filterAndSortMatches(
                    activeTabMatches,
                    statusFilter,
                    cvRequestsByOpportunity,
                    matchActivityByOpportunity,
                    pinned
                  )}
                  emptyMessage={
                    state.matches.length === 0 && statusFilter === 'Open' ? (
                      <span data-testid="no-matches-reason">
                        <NoMatchesReason occupationField={state.occupationField} fieldListingCount={state.fieldListingCount} />
                      </span>
                    ) : statusFilter === 'CvRequested' && !canRequestCv(state.effectiveTier)
                      ? cvRequestedEmptyMessage(lang)
                      : statusFilter === 'Open'
                        ? m.noOpenMatches(activeTab)
                        : m.nothingHere
                  }
                  effectiveTier={state.effectiveTier}
                  cvRequestsByOpportunity={cvRequestsByOpportunity}
                  onCvRequested={handleCvRequested}
                  matchActivityByOpportunity={matchActivityByOpportunity}
                  onMatchActivityChanged={handleMatchActivityChanged}
                />
                <OutOfViewNote
                  statusFilter={statusFilter}
                  hiddenCount={countForFilter(activeTabMatches, 'Hidden', cvRequestsByOpportunity, matchActivityByOpportunity)}
                  closedCount={
                    countForFilter(activeTabMatches, 'Everything', cvRequestsByOpportunity, matchActivityByOpportunity) -
                    countForFilter(activeTabMatches, 'Open', cvRequestsByOpportunity, matchActivityByOpportunity) -
                    countForFilter(activeTabMatches, 'Hidden', cvRequestsByOpportunity, matchActivityByOpportunity)
                  }
                  onShow={setStatusFilter}
                />
              </div>

              {/* Not tab-filtered — this is history, not a ranked result
                  set, so it's shown once regardless of which path tab is
                  active (a CV-requested-only entry has no path to filter
                  by anyway, since CvRequestResponse doesn't carry one). */}
              <ArchivedHistorySection
                items={buildArchivedHistory(state.matchActivity, state.cvRequests)}
              />
            </>
          )}
        </div>
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}

// useSearchParams() requires a <Suspense> boundary or the production build
// fails to prerender the route — same fix already applied elsewhere
// (/auth/verify/page.tsx, the admin opportunities path pages).
export default function MatchesPage() {
  return (
    <Suspense fallback={null}>
      <MatchesPageContent />
    </Suspense>
  );
}
