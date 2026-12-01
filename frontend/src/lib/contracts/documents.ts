// Mirrors backend/Models/UserDocument.cs's enums exactly.
export type DocumentType = 'Passport' | 'EducationCertificate' | 'LanguageCertificate' | 'Other';
export type AiVerificationStatus = 'Pending' | 'Completed' | 'Failed';
export type DocumentReviewStatus = 'PendingReview' | 'Approved' | 'Denied' | 'FlaggedRed';

// User-facing — mirrors backend/Endpoints/DocumentsEndpoints.cs's UserDocumentResponse.
// documentType is null until the AI determines it (or if AI verification
// failed) — it's never user-selected, see the comment on the backend model.
export interface UserDocumentSummary {
  id: string;
  name: string;
  documentType: DocumentType | null;
  originalFileName: string;
  contentType: string;
  uploadedAt: string;
  // Short-lived SAS URL, regenerated on every fetch — never persisted. Lets
  // the uploader view their own file the same way the admin review UI
  // already can (added 2026-11-30 — this was missing entirely before).
  previewUrl: string | null;
  aiVerificationStatus: AiVerificationStatus;
  reviewStatus: DocumentReviewStatus;
  reviewedAt: string | null;
  reviewNote: string | null;
  // Set only when this upload was explicitly submitted as a correction to
  // a specific Denied document (self-service document correction, built
  // 2026-08-30) — see DocumentsSection.tsx's "Upload a corrected version".
  supersedesDocumentId: string | null;
}
