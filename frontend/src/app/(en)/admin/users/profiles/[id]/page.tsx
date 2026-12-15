'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AdminUnauthorizedError,
  deleteUser,
  getUserDetail,
  markProfileReviewed,
  markCvReviewed,
  recomputeVerifiedData,
  reviewDocument,
  sendMessageToUser,
} from '@/lib/api/admin-users';
import type { AdminMatchActivity, AdminMatchSignals, AdminDocument, AdminPurchase, AdminUserDetail, ReviewDocumentRequest } from '@/lib/contracts/admin-users';
import { matchStatusLabel, reasonLabel } from '@/lib/match-status';
import type { IntakeProfile, IntakeStatus } from '@/lib/contracts/intake';
import { CompactMessageThread } from '@/components/admin/admin-message-thread';
import { useAdminKey } from '@/hooks/useAdminKey';
import { useAdminReplyNotifications } from '@/hooks/useAdminReplyNotifications';

function humanizeEnumValue(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const REVIEW_STATUS_STYLES: Record<AdminDocument['reviewStatus'], string> = {
  PendingReview: 'bg-amber-50 text-amber-700',
  Approved: 'bg-emerald-50 text-emerald-700',
  Denied: 'bg-slate-100 text-slate-600',
  FlaggedRed: 'bg-red-50 text-red-700',
};

// A document row's blob can be missing (confirmed live 2026-12-01 QA pass:
// several seeded test personas' document rows reference blobs that were
// never actually uploaded, returning a real 404 from the SAS URL) — without
// this, the browser just renders a broken-image icon with no explanation.
function AdminDocumentThumbnail({ previewUrl, alt }: { previewUrl: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <p className="mt-3 text-xs text-slate-400">Preview unavailable.</p>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={previewUrl}
      alt={alt}
      onError={() => setFailed(true)}
      className="mt-3 max-h-72 w-auto rounded-2xl border border-slate-200 object-contain"
    />
  );
}

function DocumentCard({
  document,
  onReview,
}: {
  document: AdminDocument;
  onReview: (documentId: string, request: ReviewDocumentRequest) => Promise<void>;
}) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState<ReviewDocumentRequest['status'] | null>(null);

  const handleAction = async (status: ReviewDocumentRequest['status']) => {
    setSubmitting(status);
    try {
      await onReview(document.id, { status, note: note.trim() || null });
      setNote('');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            {document.documentType ? humanizeEnumValue(document.documentType) : 'Type not yet determined'}
          </p>
          <h3 className="mt-1 text-sm font-semibold text-slate-950">{document.name}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {document.originalFileName} · Uploaded {formatDateTime(document.uploadedAt)}
          </p>
          {document.supersedesDocumentId && (
            <p className="mt-1 text-xs font-semibold text-amber-700">
              Corrects: {document.supersedesDocumentName ?? 'a previously denied document'}
            </p>
          )}
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${REVIEW_STATUS_STYLES[document.reviewStatus]}`}
        >
          {humanizeEnumValue(document.reviewStatus)}
        </span>
      </div>

      {document.previewUrl &&
        (document.contentType === 'application/pdf' ? (
          <a
            href={document.previewUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block text-xs text-emerald-700 underline underline-offset-2"
          >
            Open PDF
          </a>
        ) : (
          <AdminDocumentThumbnail previewUrl={document.previewUrl} alt={document.originalFileName} />
        ))}

      <div className="mt-4 rounded-2xl bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
          AI review — {document.aiVerificationStatus}
        </p>
        {document.aiVerificationStatus === 'Completed' ? (
          <>
            {document.aiSummary && <p className="mt-2 text-sm text-slate-700">{document.aiSummary}</p>}
            <dl className="mt-3 grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2">
              <div>
                <dt className="inline font-semibold">Extracted name: </dt>
                <dd className="inline">{document.aiExtractedName || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Matches profile: </dt>
                <dd className="inline">
                  {document.aiNameMatchesProfile == null
                    ? '—'
                    : document.aiNameMatchesProfile
                      ? 'Yes'
                      : 'No'}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold">Detected type: </dt>
                <dd className="inline">{document.aiDocumentTypeDetected || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Issuer: </dt>
                <dd className="inline">{document.aiIssuerOrInstitution || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Expiry: </dt>
                <dd className="inline">{document.aiExpiryDate || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Legible: </dt>
                <dd className="inline">
                  {document.aiLegible == null ? '—' : document.aiLegible ? 'Yes' : 'No'}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold">Date of birth: </dt>
                <dd className="inline">{document.aiDateOfBirth || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Nationality: </dt>
                <dd className="inline">{document.aiNationality || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Document number: </dt>
                <dd className="inline">{document.aiDocumentNumber || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Education level: </dt>
                <dd className="inline">{document.aiHighestEducationLevel || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Field of study: </dt>
                <dd className="inline">{document.aiFieldOfStudy || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Occupation field: </dt>
                <dd className="inline">{document.aiOccupationField || '—'}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Certified language/level: </dt>
                <dd className="inline">
                  {document.aiCertifiedLanguage && document.aiCertifiedLevel
                    ? `${document.aiCertifiedLanguage} — ${document.aiCertifiedLevel}`
                    : '—'}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] text-slate-400">
              These fields are written onto the account&rsquo;s verified profile if you Approve this document.
            </p>
            {document.aiFlags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {document.aiFlags.map((flag, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700"
                  >
                    {flag}
                  </span>
                ))}
              </div>
            )}
          </>
        ) : document.aiVerificationStatus === 'Failed' ? (
          <p className="mt-2 text-sm text-slate-600">
            AI verification failed for this document — review it manually below.
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate-600">Verification in progress…</p>
        )}
      </div>

      {document.reviewNote && (
        <p className="mt-3 text-xs text-slate-500">
          <span className="font-semibold">Review note: </span>
          {document.reviewNote}
        </p>
      )}
      {document.rejectionMessageSent && (
        <p className="mt-1 text-xs text-slate-400">The user was notified — see their in-app message.</p>
      )}

      {document.reviewStatus === 'PendingReview' && (
        <div className="mt-4 space-y-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (shown to the user in their in-app message for Deny / Flag red)"
            rows={2}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => handleAction('Approved')}
              className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting === 'Approved' ? 'Approving…' : 'Approve'}
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => handleAction('Denied')}
              className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting === 'Denied' ? 'Denying…' : 'Deny'}
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => handleAction('FlaggedRed')}
              className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting === 'FlaggedRed' ? 'Flagging…' : 'Flag red'}
            </button>
          </div>
        </div>
      )}

      {document.reviewStatus !== 'PendingReview' && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => handleAction('PendingReview')}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting === 'PendingReview' ? 'Reverting…' : 'Revert to pending review'}
          </button>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Undo this decision — puts the document back up for review. If this was the account&rsquo;s
            only FlaggedRed document, clears the fraud flag too and lets the user upload again.
          </p>
        </div>
      )}
    </div>
  );
}

// Admin-initiated full account deletion — mirrors the self-service
// DangerZone on /account/page.tsx (same real, complete removal, same
// two-step confirm), but reachable by the founder for cases the user
// themself can't or won't act on (e.g. a fraud-flagged account).
function DeleteUserSection({ onDelete }: { onDelete: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDelete();
    } catch {
      setError('Failed to delete this account — try again.');
      setDeleting(false);
    }
  };

  return (
    <section className="mt-6 rounded-3xl border border-red-200 bg-red-50/40 p-5">
      <h2 className="text-sm font-semibold text-red-900">Delete account</h2>
      <p className="mt-1 text-xs text-red-700">
        Permanently deletes this user&rsquo;s account, profile, and every uploaded document. This
        cannot be undone.
      </p>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-3 rounded-full border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
        >
          Delete this account
        </button>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium text-red-900">Are you sure?</p>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? 'Deleting…' : 'Yes, delete everything'}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => setConfirming(false)}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </section>
  );
}

// Best-effort name suggestion when nothing has been confirmed yet — picks a
// Passport's extracted name first (most authoritative for identity), else
// whichever document has one. Excludes documents a human already rejected
// (Denied/FlaggedRed) — those aren't a basis for suggesting real identity.
// `alreadyApproved` distinguishes two cases with different fixes: a
// still-pending document (approving it is what would confirm the name) vs.
// one approved before verified-data promotion existed, 2026-08-16 (nothing
// left to approve — needs the "Recompute" action instead).
function suggestedName(
  documents: AdminDocument[]
): { name: string; source: string; alreadyApproved: boolean } | null {
  const withName = documents.filter(
    (d) =>
      d.aiVerificationStatus === 'Completed' &&
      d.aiExtractedName &&
      d.aiExtractedName.trim().length > 0 &&
      d.reviewStatus !== 'Denied' &&
      d.reviewStatus !== 'FlaggedRed'
  );
  if (withName.length === 0) return null;
  const chosen = withName.find((d) => d.documentType === 'Passport') ?? withName[0];
  return { name: chosen.aiExtractedName as string, source: chosen.name, alreadyApproved: chosen.reviewStatus === 'Approved' };
}

type ConsistencyVerdict = 'match' | 'mismatch' | 'review';

interface ConsistencyRow {
  label: string;
  selfReported: string;
  documentValue: string;
  source: string;
  verdict: ConsistencyVerdict;
}

// Compares Level-1 self-reported answers against what each AI-reviewed
// document actually says, one row per (document, comparable field) pair.
// Structured fields (education/language level) get a real equality
// verdict; free text (nationality vs. self-reported country) only gets a
// literal case-insensitive compare, labeled "review" either way rather
// than asserting semantic sameness — same "AI proposes, human judges"
// discipline as aiNameMatchesProfile elsewhere in this pipeline.
function buildConsistencyRows(user: AdminUserDetail): ConsistencyRow[] {
  const rows: ConsistencyRow[] = [];

  for (const doc of user.documents) {
    if (doc.aiVerificationStatus !== 'Completed') continue;

    if (doc.documentType === 'EducationCertificate' && doc.aiHighestEducationLevel && user.highestEducation) {
      rows.push({
        label: 'Highest education',
        selfReported: user.highestEducation,
        documentValue: doc.aiHighestEducationLevel,
        source: doc.name,
        verdict: doc.aiHighestEducationLevel === user.highestEducation ? 'match' : 'mismatch',
      });
    }

    if (doc.documentType === 'LanguageCertificate' && doc.aiCertifiedLanguage && doc.aiCertifiedLevel) {
      const selfLevel =
        doc.aiCertifiedLanguage === 'German'
          ? user.germanLevel
          : doc.aiCertifiedLanguage === 'English'
            ? user.englishLevel
            : null;
      if (selfLevel) {
        rows.push({
          label: `${doc.aiCertifiedLanguage} level`,
          selfReported: selfLevel,
          documentValue: doc.aiCertifiedLevel,
          source: doc.name,
          verdict: selfLevel === doc.aiCertifiedLevel ? 'match' : 'mismatch',
        });
      }
    }

    if (doc.documentType === 'Passport' && doc.aiNationality && user.country) {
      rows.push({
        label: 'Country / nationality',
        selfReported: user.country,
        documentValue: doc.aiNationality,
        source: doc.name,
        verdict: doc.aiNationality.trim().toLowerCase() === user.country.trim().toLowerCase() ? 'match' : 'review',
      });
    }
  }

  return rows;
}

// Documents don't have a self-reported name to compare against (no name
// question exists in the assessment), so the useful check here is whether
// multiple documents agree with each other on the name.
function buildNameAgreement(
  documents: AdminDocument[]
): { agree: boolean; entries: { name: string; source: string }[] } | null {
  const named = documents.filter(
    (d) => d.aiVerificationStatus === 'Completed' && d.aiExtractedName && d.aiExtractedName.trim().length > 0
  );
  if (named.length < 2) return null;

  const normalized = new Set(named.map((d) => (d.aiExtractedName as string).trim().toLowerCase()));
  return {
    agree: normalized.size === 1,
    entries: named.map((d) => ({ name: d.aiExtractedName as string, source: d.name })),
  };
}

const CONSISTENCY_STYLES: Record<ConsistencyVerdict, string> = {
  match: 'bg-emerald-50 text-emerald-700',
  mismatch: 'bg-red-50 text-red-700',
  review: 'bg-amber-50 text-amber-700',
};

const CONSISTENCY_LABELS: Record<ConsistencyVerdict, string> = {
  match: 'Matches',
  mismatch: 'Different',
  review: 'Review',
};

function DataConsistencySection({ user }: { user: AdminUserDetail }) {
  const rows = buildConsistencyRows(user);
  const nameAgreement = buildNameAgreement(user.documents);

  if (rows.length === 0 && !nameAgreement) {
    return null;
  }

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Self-reported vs. documents</h2>
      <p className="mt-1 text-xs text-slate-500">
        Comparing what the user told us against what their AI-reviewed documents actually say — a
        difference isn&rsquo;t proof of anything wrong, it just means it&rsquo;s worth a closer look.
      </p>

      <div className="mt-3 space-y-2">
        {rows.map((row, i) => (
          <div
            key={i}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3"
          >
            <div className="text-xs text-slate-700">
              <p className="font-semibold">{row.label}</p>
              <p className="mt-0.5">
                Self-reported: <span className="font-medium">{row.selfReported}</span> · From
                &ldquo;{row.source}&rdquo;: <span className="font-medium">{row.documentValue}</span>
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${CONSISTENCY_STYLES[row.verdict]}`}>
              {CONSISTENCY_LABELS[row.verdict]}
            </span>
          </div>
        ))}

        {nameAgreement && (
          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">Name across documents</p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  nameAgreement.agree ? CONSISTENCY_STYLES.match : CONSISTENCY_STYLES.mismatch
                }`}
              >
                {nameAgreement.agree ? 'Matches' : 'Different'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {nameAgreement.entries.map((e) => `"${e.name}" (${e.source})`).join(' · ')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

const INTAKE_STATUS_LABELS: Record<IntakeStatus, string> = {
  NotStarted: 'Not started',
  InProgress: 'In progress',
  Submitted: 'Submitted for review',
};

// Closes a real gap found live 2026-10-01: a Tier2+ CV request showed up in
// the admin queue with no way to see the actual intake content (work
// history, education, skills) it's meant to be built from, anywhere in the
// admin UI — this was the missing link between "a request came in" and
// "here's what to actually write." Photo preview isn't included yet (no
// admin-facing SAS-URL endpoint for it exists) — a known, non-blocking gap,
// since the text content here is what a CV is actually built from.
function IntakeSection({
  intake,
  onMarkCvReviewed,
  markingCvReviewed,
}: {
  intake: IntakeProfile | null;
  onMarkCvReviewed: () => void;
  markingCvReviewed: boolean;
}) {
  if (!intake) {
    return (
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">CV profile (Tier 2 intake)</h2>
        <p className="mt-1 text-sm text-slate-500">
          This user hasn&apos;t started their CV intake profile yet.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">CV profile (Tier 2 intake)</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {INTAKE_STATUS_LABELS[intake.status]}
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        What this user entered for CV generation — the actual content a CV/cover letter request
        should be built from.
      </p>
      {/* The admin side of "Save & submit CV for review" (2026-12-04) — a
        paid Silver deliverable that used to have no signal anywhere. Marking
        it reviewed only clears the flag; tell the user what you found in
        Messages. */}
      {intake.status === 'Submitted' && intake.reviewedAt === null && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
          <p className="text-xs text-amber-800">
            Submitted for review{intake.submittedAt ? ` on ${formatDateTime(intake.submittedAt)}` : ''} — check the
            CV content below and reply in Messages if anything needs changing.
          </p>
          <button
            type="button"
            onClick={onMarkCvReviewed}
            disabled={markingCvReviewed}
            className="shrink-0 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {markingCvReviewed ? 'Marking…' : 'Mark CV reviewed'}
          </button>
        </div>
      )}
      {intake.status === 'Submitted' && intake.reviewedAt !== null && (
        <p className="mt-3 text-xs text-slate-500">Reviewed {formatDateTime(intake.reviewedAt)}.</p>
      )}

      <dl className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
        {intake.phoneNumber && (
          <div><dt className="inline font-semibold">Phone: </dt><dd className="inline">{intake.phoneNumber}</dd></div>
        )}
        {intake.address && (
          <div><dt className="inline font-semibold">Address: </dt><dd className="inline">{intake.address}</dd></div>
        )}
        {intake.dateOfBirth && (
          <div><dt className="inline font-semibold">Date of birth: </dt><dd className="inline">{intake.dateOfBirth}</dd></div>
        )}
        <div><dt className="inline font-semibold">Photo: </dt><dd className="inline">{intake.hasPhoto ? 'Uploaded' : 'None'}</dd></div>
        {intake.drivingLicence && (
          <div><dt className="inline font-semibold">Driving licence: </dt><dd className="inline">Yes</dd></div>
        )}
        {intake.technicalSkills && (
          <div className="sm:col-span-2"><dt className="inline font-semibold">Skills: </dt><dd className="inline">{intake.technicalSkills}</dd></div>
        )}
        {intake.certifications && (
          <div className="sm:col-span-2"><dt className="inline font-semibold">Certifications: </dt><dd className="inline">{intake.certifications}</dd></div>
        )}
        {intake.hobbies && (
          <div className="sm:col-span-2"><dt className="inline font-semibold">Hobbies: </dt><dd className="inline">{intake.hobbies}</dd></div>
        )}
      </dl>

      {intake.summary && (
        <div className="mt-3 rounded-2xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">Summary</p>
          <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{intake.summary}</p>
        </div>
      )}

      {intake.experience.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-700">Experience</p>
          <div className="mt-2 space-y-2">
            {intake.experience.map((entry, i) => (
              <div key={i} className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">
                  {entry.title} — {entry.employer}
                  {entry.location ? `, ${entry.location}` : ''}
                </p>
                <p className="mt-0.5 text-slate-500">
                  {entry.startDate ?? '?'} – {entry.endDate ?? 'present'}
                </p>
                {entry.bullets.length > 0 && (
                  <ul className="mt-1 list-disc ps-4">
                    {entry.bullets.map((bullet, bi) => (
                      <li key={bi}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {intake.education.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-700">Education</p>
          <div className="mt-2 space-y-2">
            {intake.education.map((entry, i) => (
              <div key={i} className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">
                  {entry.qualification} — {entry.institution}
                </p>
                <p className="mt-0.5 text-slate-500">
                  {[entry.fieldOfStudy, entry.city].filter(Boolean).join(', ')}
                  {(entry.startDate || entry.endDate) &&
                    ` · ${entry.startDate ?? '?'} – ${entry.endDate ?? 'present'}`}
                  {entry.grade && ` · Grade: ${entry.grade}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// The match tracker's founder-facing side (built 2026-10-02 as "applied
// matches", widened 2026-12-04 to every status — docs/engineering/studies/Match-Activity-Study.md).
// Self-reported by the user, same "not yet verified" discipline as
// everything else on this page — these are claims the user made, not proof.
function MatchActivitySection({
  matchActivity,
  matchSignals,
}: {
  matchActivity: AdminMatchActivity[];
  matchSignals: AdminMatchSignals;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Match activity</h2>
      <p className="mt-1 text-xs text-slate-500">
        What this user has marked on their matches (self-reported), most recent first.
      </p>
      <p className="mt-2 text-xs text-slate-600">
        {matchSignals.shownCount} matches listed to them so far · opened the official page for{' '}
        {matchSignals.openedCount}
      </p>
      {matchSignals.openedWithoutStatus.length > 0 && (
        <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/60 p-3 text-xs">
          <p className="font-semibold text-amber-900">Opened the official page, no status set yet</p>
          <ul className="mt-1.5 space-y-1 text-amber-800">
            {matchSignals.openedWithoutStatus.map((match) => (
              <li key={match.opportunityId}>
                {match.opportunityTitle} — {match.opportunityProvider} · opened {match.openCount}×, last{' '}
                {formatDateTime(match.lastOpenedAt)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {matchActivity.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No match activity yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {matchActivity.map((match) => {
            const why = reasonLabel(match.status, match.reason);
            return (
              <li key={match.opportunityId} className="rounded-2xl bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-800">{match.opportunityTitle}</p>
                <p className="mt-0.5 text-slate-500">
                  {match.opportunityProvider} · {matchStatusLabel(match.status, null)}
                  {why && ` (${why}${match.reasonNote ? `: ${match.reasonNote}` : ''})`} ·{' '}
                  {formatDateTime(match.statusChangedAt)}
                  {match.appliedAt && match.status !== 'Applied' && ` · applied ${formatDateTime(match.appliedAt)}`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const TIER_LABELS: Record<string, string> = {
  Free: 'Free',
  Tier1: 'Tier 1 — Unlock all matches',
  Tier2: 'Tier 2 — Application support',
  Tier3: 'Tier 3 — Full service',
};

// Was previously invisible anywhere on the admin side — a completed Tier 1
// payment gave no indication here at all (found live 2026-09-29). Always
// rendered, even with zero purchases, so "Free, nothing paid" is a visible
// fact rather than an absent section.
function PurchasesSection({
  effectiveTier,
  purchases,
  hasUnreviewedPurchase,
  onMarkReviewed,
  markingReviewed,
}: {
  effectiveTier: string;
  purchases: AdminPurchase[];
  hasUnreviewedPurchase: boolean;
  onMarkReviewed: () => void;
  markingReviewed: boolean;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-900">Plan &amp; payments</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            effectiveTier === 'Free' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {TIER_LABELS[effectiveTier] ?? effectiveTier}
        </span>
      </div>
      {/* Lifetime total paid by this one account — the founder's own ask
        (2026-12-02), distinct from the app-wide aggregate on /admin/revenue.
        Paid (non-refunded) purchases only, computed here from the purchases
        already in this response rather than a new backend field — this
        page already has every row it needs. */}
      <p className="mt-2 text-xs font-semibold text-slate-600">
        Total paid: €{purchases.filter((p) => p.status === 'Paid').reduce((sum, p) => sum + p.amountEur, 0)}
      </p>

      {/* The real trigger for "check this person's answers for mistakes"
        (tier-journey study, 2026-11-12) — previously an unwritten intention
        with nothing that actually surfaced it. One action covers every
        currently-unreviewed purchase, regardless of which tier(s). */}
      {hasUnreviewedPurchase && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
          <p className="text-xs text-amber-800">
            A purchase on this account hasn&apos;t been reviewed yet — check their profile answers
            for mistakes.
          </p>
          <button
            type="button"
            onClick={onMarkReviewed}
            disabled={markingReviewed}
            className="shrink-0 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {markingReviewed ? 'Marking…' : 'Mark profile reviewed'}
          </button>
        </div>
      )}

      {purchases.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No purchases yet.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {purchases.map((purchase) => (
            <div
              key={purchase.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3"
            >
              <div className="text-xs text-slate-700">
                <p className="font-semibold text-slate-900">
                  {TIER_LABELS[purchase.tier] ?? purchase.tier} — €{purchase.amountEur}
                </p>
                <p className="mt-0.5">
                  {formatDateTime(purchase.createdAt)}
                  {purchase.refundedAt ? ` · Refunded ${formatDateTime(purchase.refundedAt)}` : ''}
                </p>
                {/* Found missing live 2026-12-02 — with no way to see this,
                  a new monthly purchase (expires in ~1 month) and an old
                  grandfathered permanent one (expiresAt null, see
                  Purchase.cs's own comment) looked identical here. */}
                <p className="mt-0.5 text-slate-500">
                  {purchase.expiresAt
                    ? `Expires ${formatDateTime(purchase.expiresAt)}`
                    : 'No expiry (pre-restructure, grandfathered)'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {purchase.reviewedAt === null && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    Not reviewed
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    purchase.status === 'Refunded'
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {purchase.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Tabs — mirrors /account's own ProfileTabs pattern (point 6 of the
// 2026-10-04 UI/UX hardening pass), applied to the page that needed it most:
// this page used to stack ~9 full sections (self-reported profile, verified
// data, plan/payments, CV intake, applied matches, data consistency,
// documents — each with a full ~12-field AI review block — message history,
// a compose form, and account deletion) in one unbroken scroll. A real
// account with just 3 documents and ~30 messages already made this a very
// long page; it only gets longer as a user accumulates more of either.
// Overview bundles the "read the current state" sections (self-reported,
// verified, plan, data-consistency check) since those are judged together,
// not worked through in sequence the way Documents/Messages are.
type DetailTab = 'overview' | 'documents' | 'cv' | 'messages' | 'danger';

function UserDetailTabs({
  tab,
  onChange,
  documentCount,
  pendingDocumentCount,
  unreviewedPurchaseCount,
  cvAwaitingReview,
}: {
  tab: DetailTab;
  onChange: (tab: DetailTab) => void;
  documentCount: number;
  pendingDocumentCount: number;
  unreviewedPurchaseCount: number;
  cvAwaitingReview: boolean;
}) {
  const tabs: { key: DetailTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'documents', label: `Documents (${documentCount})` },
    { key: 'cv', label: 'CV & applications' },
    { key: 'messages', label: 'Messages' },
    { key: 'danger', label: 'Danger zone' },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map(({ key, label }) => {
        const active = key === tab;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={`relative rounded-full px-4 py-2 text-sm font-semibold transition ${
              active ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {label}
            {key === 'documents' && pendingDocumentCount > 0 && (
              <span
                className="absolute -inset-e-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white"
                aria-label={`${pendingDocumentCount} pending review`}
              >
                {pendingDocumentCount}
              </span>
            )}
            {/* Same badge pattern as Documents above, for the same kind of
              signal — a purchase on this account (any tier) hasn't been
              reviewed yet. Lives on Overview since that's where "Plan &
              payments" (and the real "Mark profile reviewed" action) is. */}
            {key === 'overview' && unreviewedPurchaseCount > 0 && (
              <span
                className="absolute -inset-e-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white"
                aria-label={`${unreviewedPurchaseCount} unreviewed purchase`}
              >
                {unreviewedPurchaseCount}
              </span>
            )}
            {key === 'cv' && cvAwaitingReview && (
              <span
                className="absolute -inset-e-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white"
                aria-label="CV awaiting review"
              >
                1
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function AdminUserProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id;

  const { adminKey, clearAdminKey } = useAdminKey();
  const { unreadReplyUserIds, markUserReplySeen } = useAdminReplyNotifications();
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recomputing, setRecomputing] = useState(false);
  const [markingReviewed, setMarkingReviewed] = useState(false);
  const [markingCvReviewed, setMarkingCvReviewed] = useState(false);
  const [tab, setTab] = useState<DetailTab>('overview');

  const loadUser = useCallback(async () => {
    setError(null);
    try {
      const data = await getUserDetail(adminKey, userId);
      setUser(data);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        clearAdminKey();
      } else {
        setError('Failed to load this user.');
      }
    }
  }, [adminKey, clearAdminKey, userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();
  }, [loadUser]);

  // Opening this page counts as having seen this user's pending reply
  // note on the list — clears their entry in the shared unread set.
  useEffect(() => {
    markUserReplySeen(userId);
  }, [userId, markUserReplySeen]);

  // If this page is open when the very user being viewed sends a reply,
  // refresh live instead of waiting for a manual reload — the exact gap
  // found live 2026-09-30. Same "refetch the whole user" pattern as
  // handleReview below, not a local splice. Also clears the note
  // immediately rather than leaving it flagged until the next list visit.
  //
  // Fixed 2026-11-09: this used to call useAdminLiveMessages directly,
  // opening a second, independent SignalR connection on top of the one
  // AdminLayout already keeps open for its whole lifetime — exactly the
  // "two sockets doing the same job" anti-pattern useAdminLiveMessages's
  // own comment warns against (confirmed live: every admin user-detail
  // page logged a real "Failed to start the connection... stopped during
  // negotiation" console error from the resulting race). Watching the
  // layout's own shared `unreadReplyUserIds` set — already updated by its
  // one connection — gets the same live refresh with no second socket.
  useEffect(() => {
    if (unreadReplyUserIds.has(userId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadUser();
      markUserReplySeen(userId);
    }
  }, [unreadReplyUserIds, userId, loadUser, markUserReplySeen]);

  // Refetches the whole user rather than locally patching one field — a
  // review action can touch documents, verified data, the fraud flag, AND
  // (for Deny/FlagRed) message history all at once, so a full reload is
  // simpler and more correct than merging each of those by hand.
  const handleReview = async (documentId: string, request: ReviewDocumentRequest) => {
    await reviewDocument(adminKey, userId, documentId, request);
    await loadUser();
  };

  const handleSendMessage = async (body: string) => {
    await sendMessageToUser(adminKey, userId, { body });
    await loadUser();
  };

  const handleDeleteUser = async () => {
    await deleteUser(adminKey, userId);
    router.push('/admin/users/profiles');
  };

  const handleRecompute = async () => {
    setRecomputing(true);
    try {
      const updated = await recomputeVerifiedData(adminKey, userId);
      setUser(updated);
    } catch {
      setError('Failed to recompute verified data — try again.');
    } finally {
      setRecomputing(false);
    }
  };

  // The real trigger behind HasUnreviewedPurchase (tier-journey study,
  // 2026-11-12) — marks every currently-unreviewed purchase on this
  // account reviewed at once, same "I looked at this person, I'm caught
  // up" semantics as the backend endpoint's own comment.
  const handleMarkReviewed = async () => {
    setMarkingReviewed(true);
    try {
      const updated = await markProfileReviewed(adminKey, userId);
      setUser(updated);
    } catch {
      setError('Failed to mark this profile reviewed — try again.');
    } finally {
      setMarkingReviewed(false);
    }
  };

  const handleMarkCvReviewed = async () => {
    setMarkingCvReviewed(true);
    try {
      const updated = await markCvReviewed(adminKey, userId);
      setUser(updated);
    } catch {
      setError('Failed to mark this CV reviewed — try again.');
    } finally {
      setMarkingCvReviewed(false);
    }
  };

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-red-600">{error}</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-500">Loading…</p>
      </main>
    );
  }

  const nameSuggestion = user.verifiedFullName ? null : suggestedName(user.documents);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/admin/users/profiles" className="text-xs text-slate-400 hover:text-slate-600">
          ← All users
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-slate-950">
              {user.verifiedFullName ?? user.fullName ?? '(no name on file)'}
              {user.verifiedFullName && (
                <span className="ms-2 align-middle text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                  Verified
                </span>
              )}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{user.email}</p>
            {nameSuggestion && !nameSuggestion.alreadyApproved && (
              <p className="mt-1 text-xs text-amber-700">
                AI found &ldquo;{nameSuggestion.name}&rdquo; in &ldquo;{nameSuggestion.source}&rdquo; —
                not yet confirmed. Approve that document to confirm it.
              </p>
            )}
            {nameSuggestion && nameSuggestion.alreadyApproved && (
              <p className="mt-1 text-xs text-amber-700">
                &ldquo;{nameSuggestion.source}&rdquo; was approved before this could be applied to the
                profile — use &ldquo;Recompute from approved documents&rdquo; below.
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            {user.fraudFlagged && (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                Fraud-flagged{user.fraudFlagNote ? ` — ${user.fraudFlagNote}` : ''}
              </span>
            )}
            {user.deletionScheduledFor && (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                Deleting {formatDateTime(user.deletionScheduledFor)}
                {user.deletionReason ? ` — "${user.deletionReason}"` : ''}
              </span>
            )}
            {user.effectiveTier !== 'Free' && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {TIER_LABELS[user.effectiveTier] ?? user.effectiveTier}
              </span>
            )}
            <button
              type="button"
              onClick={handleRecompute}
              disabled={recomputing}
              className="text-xs font-medium text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              {recomputing ? 'Recomputing…' : 'Recompute from approved documents'}
            </button>
          </div>
        </div>

        <div className="mt-6">
          <UserDetailTabs
            tab={tab}
            onChange={setTab}
            documentCount={user.documents.length}
            pendingDocumentCount={user.documents.filter((d) => d.reviewStatus === 'PendingReview').length}
            unreviewedPurchaseCount={user.purchases.filter((p) => p.reviewedAt === null).length}
            cvAwaitingReview={user.intake?.status === 'Submitted' && user.intake.reviewedAt === null}
          />
        </div>

        {tab === 'overview' && (
          <>
            <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Self-reported profile</h2>
              <dl className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                <div>
                  <dt className="inline font-semibold">Country: </dt>
                  <dd className="inline">{user.country ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Age: </dt>
                  <dd className="inline">{user.age ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Highest education: </dt>
                  <dd className="inline">{user.highestEducation ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Occupation field: </dt>
                  <dd className="inline">{user.occupationField ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Fields to move into: </dt>
                  <dd className="inline">
                    {user.targetOccupationFields && user.targetOccupationFields.length > 0
                      ? user.targetOccupationFields.join(', ')
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Desired path: </dt>
                  <dd className="inline">{user.desiredPath ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">German level: </dt>
                  <dd className="inline">{user.germanLevel ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">English level: </dt>
                  <dd className="inline">{user.englishLevel ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Passport status: </dt>
                  <dd className="inline">{user.passportStatus ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Financial situation: </dt>
                  <dd className="inline">{user.financialSituation ?? '—'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Start timeline: </dt>
                  <dd className="inline">{user.startTimeline ?? '—'}</dd>
                </div>
              </dl>
            </section>

            {(() => {
              const allVerifiedFields: [string, string | null][] = [
                ['Full name', user.verifiedFullName],
                ['Date of birth', user.verifiedDateOfBirth],
                ['Nationality', user.verifiedNationality],
                ['Passport number', user.verifiedPassportNumber],
                ['Passport status', user.verifiedPassportStatus],
                ['Passport expiry', user.verifiedPassportExpiryDate],
                ['Highest education', user.verifiedHighestEducation],
                ['Field of study', user.verifiedFieldOfStudy],
                ['Occupation field', user.verifiedOccupationField],
                ['German level', user.verifiedGermanLevel],
                ['English level', user.verifiedEnglishLevel],
                ['Certified language proof', user.verifiedHasCertifiedLanguageProof ? 'Yes' : null],
              ];
              const verifiedFields = allVerifiedFields.filter(([, value]) => value !== null);

              if (verifiedFields.length === 0) {
                return null;
              }

              return (
                <section className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50/40 p-5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-emerald-900">Verified from documents</h2>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                      Confirmed
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-emerald-800">
                    Written when you Approved a document that contained this data.
                  </p>
                  <dl className="mt-3 grid grid-cols-1 gap-2 text-xs text-emerald-900 sm:grid-cols-2">
                    {verifiedFields.map(([label, value]) => (
                      <div key={label}>
                        <dt className="inline font-semibold">{label}: </dt>
                        <dd className="inline">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })()}

            <PurchasesSection
              effectiveTier={user.effectiveTier}
              purchases={user.purchases}
              hasUnreviewedPurchase={user.hasUnreviewedPurchase}
              onMarkReviewed={handleMarkReviewed}
              markingReviewed={markingReviewed}
            />

            <DataConsistencySection user={user} />
          </>
        )}

        {tab === 'documents' && (
          <section className="mt-6">
            <h2 className="text-sm font-semibold text-slate-900">Documents</h2>
            <div className="mt-3 space-y-4">
              {user.documents.length === 0 ? (
                <p className="text-sm text-slate-500">No documents uploaded yet.</p>
              ) : (
                user.documents.map((document) => (
                  <DocumentCard key={document.id} document={document} onReview={handleReview} />
                ))
              )}
            </div>
          </section>
        )}

        {tab === 'cv' && (
          <>
            <IntakeSection
              intake={user.intake}
              onMarkCvReviewed={handleMarkCvReviewed}
              markingCvReviewed={markingCvReviewed}
            />
            <MatchActivitySection matchActivity={user.matchActivity} matchSignals={user.matchSignals} />
          </>
        )}

        {tab === 'messages' && (
          <div className="mt-6">
            <CompactMessageThread
              messages={user.messages}
              adminKey={adminKey}
              userId={userId}
              onSend={handleSendMessage}
            />
          </div>
        )}

        {tab === 'danger' && <DeleteUserSection onDelete={handleDeleteUser} />}
      </div>
    </main>
  );
}
