'use client';

import { useEffect, useRef, useState } from 'react';
import { uploadDocument } from '@/lib/api/documents';
import type { UserDocumentSummary } from '@/lib/contracts/documents';

function documentTypeLabel(type: UserDocumentSummary['documentType']): string {
  if (type === null) return 'Type not yet determined';
  return type.replace(/([a-z])([A-Z])/g, '$1 $2');
}

const STATUS_STYLES: Record<UserDocumentSummary['reviewStatus'], string> = {
  PendingReview: 'bg-amber-50 text-amber-700',
  Approved: 'bg-emerald-50 text-emerald-700',
  Denied: 'bg-slate-100 text-slate-600',
  FlaggedRed: 'bg-red-50 text-red-700',
};

function statusLabel(status: UserDocumentSummary['reviewStatus']): string {
  switch (status) {
    case 'PendingReview':
      return 'Under review';
    case 'Approved':
      return 'Approved';
    case 'Denied':
      return 'Needs another look';
    case 'FlaggedRed':
      return 'Needs attention';
  }
}

// A document row's blob can be missing (confirmed live 2026-12-01 QA pass:
// several seeded test personas' document rows reference blobs that were
// never actually uploaded, returning a real 404 from the SAS URL) — without
// this, the browser just renders a broken-image icon with no explanation.
function DocumentThumbnail({ previewUrl, alt }: { previewUrl: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p className="mt-2 text-xs text-slate-500">Preview unavailable.</p>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={previewUrl}
      alt={alt}
      onError={() => setFailed(true)}
      className="mt-2 max-h-40 w-auto rounded-xl border border-slate-200 object-contain"
    />
  );
}

// A Denied document the user has already uploaded a corrected version of
// (that newer upload's supersedesDocumentId points back at it) — found
// live 2026-12-03: the old one kept saying "Needs another look" and kept
// counting in the Documents tab badge even after it had been fixed.
export function replacedDocumentIds(documents: UserDocumentSummary[]): Set<string> {
  return new Set(
    documents.map((d) => d.supersedesDocumentId).filter((id): id is string => id !== null)
  );
}

// Feeds the Documents tab badge (AccountShell) — Denied/FlaggedRed only,
// and never one that's already been replaced.
export function countDocumentsNeedingAttention(documents: UserDocumentSummary[]): number {
  const replaced = replacedDocumentIds(documents);
  return documents.filter(
    (d) => (d.reviewStatus === 'Denied' || d.reviewStatus === 'FlaggedRed') && !replaced.has(d.id)
  ).length;
}

// The upload request only returns once the AI has finished reading the
// document (DocumentsEndpoints.cs awaits the verification call inline),
// which can take half a minute or more. There's no real progress signal
// to show, so instead of a fake percentage this steps through honest
// stage messages by elapsed time (added 2026-12-03, founder's own ask —
// the bare "Uploading…" button looked stuck).
const WAITING_STAGES: { afterSeconds: number; text: string }[] = [
  { afterSeconds: 0, text: 'Uploading your file…' },
  { afterSeconds: 3, text: 'Our AI is reading your document…' },
  { afterSeconds: 15, text: 'Checking the details…' },
  { afterSeconds: 35, text: 'Almost done — this can take up to a minute.' },
];

function UploadWaitingIndicator() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => window.clearInterval(interval);
  }, []);

  const stage = [...WAITING_STAGES].reverse().find((s) => elapsedSeconds >= s.afterSeconds) ?? WAITING_STAGES[0];
  const stageIndex = WAITING_STAGES.indexOf(stage);

  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
        />
        <p className="text-sm font-semibold text-emerald-900">{stage.text}</p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {WAITING_STAGES.map((s, index) => (
          <span
            key={s.text}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              index < stageIndex
                ? 'bg-emerald-500'
                : index === stageIndex
                  ? 'animate-pulse bg-emerald-400'
                  : 'bg-emerald-100'
            }`}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-emerald-800">
        You can stay on this page — no need to upload again. {elapsedSeconds > 0 && `(${elapsedSeconds}s)`}
      </p>
    </div>
  );
}

// One document at a time, deliberately: name it, pick the file, upload —
// no batch fields, no dropdown (the AI determines the type from the
// document itself, see backend/Models/UserDocument.cs's comment). Every
// field stacks vertically and stays within the card's own width, so the
// submit button can never overflow the container the way the old
// horizontal layout did.
export function DocumentsSection({
  documents,
  onUploaded,
}: {
  documents: UserDocumentSummary[] | null;
  onUploaded: () => void;
}) {
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Set by clicking "Upload a corrected version" on a Denied document below
  // — self-service document correction, built 2026-08-30. Re-upload itself
  // always worked (no limit on adding a new document); what was missing was
  // an explicit link from the new upload back to what it's fixing, so the
  // admin doesn't have to match two unrelated-looking rows by eye.
  const [correcting, setCorrecting] = useState<UserDocumentSummary | null>(null);
  // Clearing `file` state alone left the native picker still showing the
  // old filename after a successful upload (found live 2026-12-03) — the
  // input itself is uncontrolled, so it has to be reset directly.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replacedIds = documents ? replacedDocumentIds(documents) : new Set<string>();

  const startCorrection = (doc: UserDocumentSummary) => {
    setCorrecting(doc);
    setName(doc.name);
    setMessage(null);
  };

  const cancelCorrection = () => {
    setCorrecting(null);
    setName('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !name.trim()) return;

    setSubmitting(true);
    setMessage(null);
    try {
      await uploadDocument(file, name.trim(), correcting?.id);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setName('');
      setMessage(
        correcting
          ? "Corrected version uploaded — it's being reviewed now."
          : "Uploaded — it's being reviewed now."
      );
      setCorrecting(null);
      onUploaded();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed — try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Your documents</h2>
      <p className="mt-1 text-xs text-slate-500">
        Self-reported, not yet verified — an AI identifies the document and does a first pass,
        then a person on our team makes the final call. Add documents one at a time. JPEG, PNG,
        or PDF, up to 10MB.
      </p>

      {correcting && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <span>
            Uploading a corrected version of <strong>{correcting.name}</strong>.
          </span>
          <button
            type="button"
            onClick={cancelCorrection}
            className="shrink-0 font-semibold underline underline-offset-2 hover:text-amber-900"
          >
            Cancel
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex w-full flex-col gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name this document (e.g. My passport)"
          aria-label="Document name"
          maxLength={200}
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
        />
        <input
          ref={fileInputRef}
          disabled={submitting}
          type="file"
          aria-label="Document file (JPEG, PNG or PDF)"
          accept="image/jpeg,image/png,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 file:mr-3 file:rounded-full file:border-0 file:bg-emerald-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950"
        />
        <button
          type="submit"
          disabled={!file || !name.trim() || submitting}
          // Explicit disabled colors instead of opacity-50 — opacity faded
          // both the emerald bg and near-black text toward white together,
          // landing around 3:1 contrast (fails WCAG AA's 4.5:1 for this
          // text size). slate-200/slate-600 reads clearly as inactive
          // while staying legible (~5:1).
          className="w-full rounded-full bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
        >
          {submitting ? 'Uploading…' : 'Upload document'}
        </button>
        {submitting && <UploadWaitingIndicator />}
      </form>
      {message && !submitting && <p className="mt-2 text-xs text-slate-500">{message}</p>}

      <div className="mt-4 space-y-3">
        {documents === null ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : documents.length === 0 ? (
          <p className="text-sm text-slate-500">No documents uploaded yet.</p>
        ) : (
          documents.map((doc) => {
            const replaced = replacedIds.has(doc.id);
            return (
            <div
              key={doc.id}
              className={`rounded-2xl border border-slate-200 bg-slate-50 p-4 ${replaced ? 'opacity-60' : ''}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-950">{doc.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{documentTypeLabel(doc.documentType)}</p>
                </div>
                {replaced ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                    Replaced by a newer upload
                  </span>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[doc.reviewStatus]}`}
                  >
                    {statusLabel(doc.reviewStatus)}
                  </span>
                )}
              </div>
              {doc.previewUrl && doc.contentType !== 'application/pdf' && (
                <DocumentThumbnail previewUrl={doc.previewUrl} alt={doc.originalFileName} />
              )}
              {doc.reviewNote && doc.reviewStatus !== 'Approved' && (
                <p className="mt-2 text-xs text-slate-500">{doc.reviewNote}</p>
              )}
              {(doc.previewUrl || (doc.reviewStatus === 'Denied' && !replaced)) && (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {doc.previewUrl && doc.contentType === 'application/pdf' && (
                    <a
                      href={doc.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                    >
                      Open PDF
                    </a>
                  )}
                  {doc.reviewStatus === 'Denied' && !replaced && (
                    <button
                      type="button"
                      onClick={() => startCorrection(doc)}
                      className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                    >
                      Upload a corrected version
                    </button>
                  )}
                </div>
              )}
            </div>
            );
          })
        )}
      </div>
    </section>
  );
}
