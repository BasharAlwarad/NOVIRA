'use client';

import { useEffect, useRef, useState } from 'react';
import { uploadDocument } from '@/lib/api/documents';
import type { UserDocumentSummary } from '@/lib/contracts/documents';
import type { Lang } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { ACCOUNT_MESSAGES, DOCUMENTS_MESSAGES } from '@/lib/i18n/messages/account';

function documentTypeLabel(type: UserDocumentSummary['documentType'], lang: Lang): string {
  const t = DOCUMENTS_MESSAGES[lang];
  return type === null ? t.typeUnknown : t.types[type];
}

const STATUS_STYLES: Record<UserDocumentSummary['reviewStatus'], string> = {
  PendingReview: 'bg-amber-50 text-amber-700',
  Approved: 'bg-emerald-50 text-emerald-700',
  Denied: 'bg-slate-100 text-slate-600',
  FlaggedRed: 'bg-red-50 text-red-700',
};

// A document row's blob can be missing (confirmed live 2026-12-01 QA pass:
// several seeded test personas' document rows reference blobs that were
// never actually uploaded, returning a real 404 from the SAS URL) — without
// this, the browser just renders a broken-image icon with no explanation.
function DocumentThumbnail({ previewUrl, alt }: { previewUrl: string; alt: string }) {
  const lang = useLang();
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p className="mt-2 text-xs text-slate-500">{DOCUMENTS_MESSAGES[lang].previewUnavailable}</p>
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
// the bare "Uploading…" button looked stuck). Texts: DOCUMENTS_MESSAGES.waiting.
const WAITING_STAGE_SECONDS = [0, 3, 15, 35];

function UploadWaitingIndicator() {
  const t = DOCUMENTS_MESSAGES[useLang()];
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => window.clearInterval(interval);
  }, []);

  const stageIndex = WAITING_STAGE_SECONDS.findLastIndex((afterSeconds) => elapsedSeconds >= afterSeconds);

  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
        />
        <p className="text-sm font-semibold text-emerald-900">{t.waiting[stageIndex]}</p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {WAITING_STAGE_SECONDS.map((afterSeconds, index) => (
          <span
            key={afterSeconds}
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
        {t.stayOnPage} {elapsedSeconds > 0 && t.elapsed(elapsedSeconds)}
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
  const lang = useLang();
  const t = DOCUMENTS_MESSAGES[lang];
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
        correcting ? t.uploadedCorrected : t.uploaded
      );
      setCorrecting(null);
      onUploaded();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t.uploadFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">{t.title}</h2>
      <p className="mt-1 text-xs text-slate-500">
        {t.intro}
      </p>

      {correcting && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <span>
            {t.correcting}{' '}
            <strong>
              <bdi>{correcting.name}</bdi>
            </strong>
            .
          </span>
          <button
            type="button"
            onClick={cancelCorrection}
            className="shrink-0 font-semibold underline underline-offset-2 hover:text-amber-900"
          >
            {t.cancel}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex w-full flex-col gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.namePlaceholder}
          aria-label={t.nameLabel}
          maxLength={200}
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
        />
        <input
          ref={fileInputRef}
          disabled={submitting}
          type="file"
          aria-label={t.fileLabel}
          accept="image/jpeg,image/png,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 file:me-3 file:rounded-full file:border-0 file:bg-emerald-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950"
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
          {submitting ? t.uploading : t.upload}
        </button>
        {submitting && <UploadWaitingIndicator />}
      </form>
      {message && !submitting && <p className="mt-2 text-xs text-slate-500">{message}</p>}

      <div className="mt-4 space-y-3">
        {documents === null ? (
          <p className="text-sm text-slate-500">{ACCOUNT_MESSAGES[lang].loading}</p>
        ) : documents.length === 0 ? (
          <p className="text-sm text-slate-500">{t.none}</p>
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
                  <p className="text-sm font-semibold text-slate-950"><bdi>{doc.name}</bdi></p>
                  <p className="mt-1 text-xs text-slate-500">{documentTypeLabel(doc.documentType, lang)}</p>
                </div>
                {replaced ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                    {t.replaced}
                  </span>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[doc.reviewStatus]}`}
                  >
                    {t.status[doc.reviewStatus]}
                  </span>
                )}
              </div>
              {doc.previewUrl && doc.contentType !== 'application/pdf' && (
                <DocumentThumbnail previewUrl={doc.previewUrl} alt={doc.originalFileName} />
              )}
              {doc.reviewNote && doc.reviewStatus !== 'Approved' && (
                <p dir="auto" className="mt-2 text-xs text-slate-500">{doc.reviewNote}</p>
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
                      {t.openPdf}
                    </a>
                  )}
                  {doc.reviewStatus === 'Denied' && !replaced && (
                    <button
                      type="button"
                      onClick={() => startCorrection(doc)}
                      className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                    >
                      {t.uploadCorrected}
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
