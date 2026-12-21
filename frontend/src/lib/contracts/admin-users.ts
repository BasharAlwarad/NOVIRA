import type { MatchStatus, MatchStatusReason } from '@/lib/contracts/match-activity';
import type { ProfileSnapshot, VerifiedProfile } from '@/lib/contracts/leads';
import type { DocumentType, AiVerificationStatus, DocumentReviewStatus } from '@/lib/contracts/documents';
import type { Message } from '@/lib/contracts/messages';
import type { EffectiveTier } from '@/lib/contracts/account';
import type { IntakeProfile } from '@/lib/contracts/intake';

// Mirrors backend/Endpoints/DocumentsAdminEndpoints.cs's response records.

export interface AdminUserListItem {
  id: string;
  email: string;
  fullName: string | null;
  // Level 3 — set once an admin approves a document containing a name.
  // fullName is realistically always null (nothing collects it yet), so
  // the UI prefers this field when displaying a name.
  verifiedFullName: string | null;
  fraudFlagged: boolean;
  pendingDocumentCount: number;
  createdAt: string;
  effectiveTier: EffectiveTier;
  // Non-null while the account-deletion cooling-off window is active — see
  // backend/Endpoints/AccountEndpoints.cs.
  deletionScheduledFor: string | null;
  deletionReason: string | null;
  // True when this user has at least one Purchase with reviewedAt still
  // null (see Purchase.cs's own comment) — the real, tracked "go check this
  // person's profile answers" trigger added 2026-11-12, for every tier, not
  // just Tier 1.
  hasUnreviewedPurchase: boolean;
  // Sum of amountEur across every Paid (non-refunded) purchase — lifetime
  // revenue from this one account. Added 2026-12-02.
  totalPaidEur: number;
  // A submitted CV not yet marked reviewed (IntakeProfile.SubmittedAt) —
  // the "CV submitted" filter. Added 2026-12-04.
  cvAwaitingReview: boolean;
}

// Mirrors backend/Endpoints/DocumentsAdminEndpoints.cs's AdminPurchaseResponse —
// the real payment ledger for one user, admin-visible.
export interface AdminPurchase {
  id: string;
  tier: string;
  amountEur: number;
  status: 'Paid' | 'Refunded';
  createdAt: string;
  refundedAt: string | null;
  reviewedAt: string | null;
  // Monthly-access restructure (2026-11-30) — null means "never expires"
  // (a legacy, pre-restructure purchase); every new purchase sets this.
  // Added to this response 2026-12-02 — previously invisible to admins.
  expiresAt: string | null;
}

// Mirrors backend/Endpoints/RevenueAdminEndpoints.cs's AdminRevenueResponse —
// lifetime revenue across every user, a separate aggregate view from each
// user's own totalPaidEur above. Added 2026-12-02.
export interface AdminRevenue {
  totalRevenueEur: number;
  totalRefundedEur: number;
  tier1RevenueEur: number;
  tier2RevenueEur: number;
  tier3RevenueEur: number;
  paidPurchaseCount: number;
  refundedPurchaseCount: number;
  payingUserCount: number;
  // Of the purchases counted, how many come from deleted accounts — kept
  // for the 8-year legal period (backend BillingArchiveService).
  deletedAccountPurchaseCount: number;
}

// Mirrors RevenueAdminEndpoints.cs's AdminUnrecordedPaymentResponse — a
// real Stripe charge that verify-session refused to record (added
// 2026-12-03, see backend/Models/UnrecordedPayment.cs).
export interface AdminUnrecordedPayment {
  id: string;
  // null when the Stripe webhook couldn't tie the payment to any account —
  // userEmail is then the payer's email from Stripe.
  userId: string | null;
  userEmail: string;
  stripeSessionId: string;
  tier: 'Tier1' | 'Tier2' | 'Tier3';
  amountCents: number | null;
  currency: string | null;
  reason: string;
  createdAt: string;
  resolvedAt: string | null;
}

// Mirrors AdminNavEndpoints.cs — how many items on each admin page are
// waiting on the founder, for the sidebar's count badges.
export interface AdminNavCounts {
  inbox: number;
  users: number;
  cvRequests: number;
  tier3Cases: number;
  revenue: number;
}

export interface AdminDocument {
  id: string;
  name: string;
  documentType: DocumentType | null;
  originalFileName: string;
  contentType: string;
  uploadedAt: string;
  previewUrl: string | null; // short-lived SAS URL, regenerated per fetch
  aiVerificationStatus: AiVerificationStatus;
  aiExtractedName: string | null;
  aiNameMatchesProfile: boolean | null;
  aiDocumentTypeDetected: string | null;
  aiIssuerOrInstitution: string | null;
  aiExpiryDate: string | null;
  aiLegible: boolean | null;
  aiDateOfBirth: string | null;
  aiNationality: string | null;
  aiDocumentNumber: string | null;
  aiHighestEducationLevel: string | null;
  aiFieldOfStudy: string | null;
  aiOccupationField: string | null;
  aiCertifiedLanguage: string | null;
  aiCertifiedLevel: string | null;
  aiFlags: string[];
  aiSummary: string | null;
  aiVerifiedAt: string | null;
  reviewStatus: DocumentReviewStatus;
  reviewedAt: string | null;
  reviewNote: string | null;
  rejectionMessageSent: boolean;
  // Set only when the user explicitly re-uploaded this as a correction to
  // a specific Denied document (self-service document correction, built
  // 2026-08-30). supersedesDocumentName is resolved server-side where
  // possible (list/detail views) — null right after a single-document
  // review action, where the frontend's full-refetch-after-review pattern
  // picks it up moments later regardless.
  supersedesDocumentId: string | null;
  supersedesDocumentName: string | null;
}

// ProfileSnapshot's fields are spread in directly (fullName/createdAt/fraud
// fields sit alongside them, same as backend/Models/User.cs) — no separate
// "profile" sub-object, matching how AdminUserDetailResponse is shaped.
export interface AdminUserDetail extends ProfileSnapshot, VerifiedProfile {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
  fraudFlagged: boolean;
  fraudFlaggedAt: string | null;
  fraudFlagNote: string | null;
  profileUpdatedAt: string | null;
  effectiveTier: EffectiveTier;
  purchases: AdminPurchase[];
  documents: AdminDocument[];
  // Every message ever sent to this user, newest first — free-text sends
  // and the automatic Deny/FlagRed notices both land here (see the backend
  // comment on AdminUserDetailResponse), so this is a full audit trail.
  messages: Message[];
  // The Tier 2 CV-intake profile (work history, education, skills), null if
  // the user hasn't started one — added 2026-10-01 to close a real gap: a
  // CV request had no way to show the actual intake content it's meant to
  // be built from, anywhere in the admin UI.
  intake: IntakeProfile | null;
  // Every match this user has set a status on — saved, hidden (with reason),
  // applied, outcomes — most recently changed first. Self-reported, never
  // verified. Mirrors backend/Endpoints/DocumentsAdminEndpoints.cs's
  // AdminMatchActivityResponse.
  matchActivity: AdminMatchActivity[];
  // Passive signals (backend MatchInteraction.cs): matches listed, official
  // pages opened, and opened ones with no status yet. Mirrors
  // AdminMatchSignalsResponse.
  matchSignals: AdminMatchSignals;
  deletionScheduledFor: string | null;
  deletionReason: string | null;
  hasUnreviewedPurchase: boolean;
}

export interface AdminOpenedMatch {
  opportunityId: string;
  opportunityTitle: string;
  opportunityProvider: string;
  openCount: number;
  lastOpenedAt: string;
}

export interface AdminMatchSignals {
  shownCount: number;
  openedCount: number;
  openedWithoutStatus: AdminOpenedMatch[];
}

export interface AdminMatchActivity {
  opportunityId: string;
  opportunityTitle: string;
  opportunityProvider: string;
  status: MatchStatus;
  reason: MatchStatusReason | null;
  reasonNote: string | null;
  appliedAt: string | null;
  statusChangedAt: string;
}

// Mirrors backend/Endpoints/InboxAdminEndpoints.cs's InboxEntry — one row
// per user whose most recent message is from them, not the team.
export interface InboxEntry {
  userId: string;
  email: string;
  fullName: string | null;
  verifiedFullName: string | null;
  effectiveTier: EffectiveTier;
  latestMessageId: string;
  latestMessageBody: string;
  latestMessageCreatedAt: string;
}

export interface ReviewDocumentRequest {
  // PendingReview (added 2026-11-29) reverts a document back to awaiting
  // review — the admin-only "undo a mistake" path (clears User.FraudFlagged
  // too, if no other document still earns it). See backend/Endpoints/
  // DocumentsAdminEndpoints.cs's PATCH handler.
  status: DocumentReviewStatus;
  note: string | null;
}

export interface SendMessageRequest {
  body: string;
}

// Mirrors backend/Endpoints/RevenueAdminEndpoints.cs's
// AdminInterviewPracticeCostResponse — G15 AI feedback cost (2026-12-21).
export interface InterviewPracticePeriod {
  answers: number;
  people: number;
  estimatedCostUsd: number;
}

export interface AdminInterviewPracticeCost {
  last7Days: InterviewPracticePeriod;
  last30Days: InterviewPracticePeriod;
  allTime: InterviewPracticePeriod;
}
