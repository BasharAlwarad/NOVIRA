'use client';

import { useCallback, useEffect, useState } from 'react';
import { listMyDocuments } from '@/lib/api/documents';
import type { UserDocumentSummary } from '@/lib/contracts/documents';
import { AccountShell } from '@/components/account/account-shell';
import { countDocumentsNeedingAttention, DocumentsSection } from '@/components/account/documents-section';
import { useAccount } from '@/hooks/useAccount';

// The Documents tab (its own route since 2026-12-03 — see AccountShell).
// Passes its own live "needs another look" count up to the tab badge, so
// uploading a corrected version clears it straight away.
export default function AccountDocumentsPage() {
  const { state } = useAccount();
  const [documents, setDocuments] = useState<UserDocumentSummary[] | null>(null);

  const loadDocuments = useCallback(() => {
    listMyDocuments()
      .then(setDocuments)
      .catch(() => {
        // The account fetch already surfaces sign-in/error state; a failed
        // document list on its own just leaves the section empty.
      });
  }, []);

  useEffect(() => {
    if (state.status === 'loaded') loadDocuments();
  }, [state.status, loadDocuments]);

  const needingAttention = documents ? countDocumentsNeedingAttention(documents) : undefined;

  return (
    <AccountShell active="documents" state={state} documentsNeedingAttention={needingAttention}>
      {() => <DocumentsSection documents={documents} onUploaded={loadDocuments} />}
    </AccountShell>
  );
}
