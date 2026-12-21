import type {
  AdminNavCounts,
  AdminRevenue,
  AdminInterviewPracticeCost,
  AdminUnrecordedPayment,
  AdminUserDetail,
  AdminUserListItem,
  InboxEntry,
  ReviewDocumentRequest,
  SendMessageRequest,
} from '@/lib/contracts/admin-users';
import type { AdminDocument } from '@/lib/contracts/admin-users';
import type { AdminMatchAnalytics } from '@/lib/contracts/admin-match-analytics';

export class AdminUnauthorizedError extends Error {
  constructor() {
    super('Unauthorized.');
    this.name = 'AdminUnauthorizedError';
  }
}

async function adminFetch(path: string, adminKey: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      'X-Admin-Key': adminKey,
    },
  });

  if (response.status === 401) {
    throw new AdminUnauthorizedError();
  }

  return response;
}

export async function listUsers(adminKey: string, search?: string): Promise<AdminUserListItem[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  const response = await adminFetch(`/api/admin/users${query}`, adminKey);

  if (!response.ok) {
    throw new Error('Failed to load users.');
  }

  return (await response.json()) as AdminUserListItem[];
}

export async function getMatchAnalytics(adminKey: string): Promise<AdminMatchAnalytics> {
  const response = await adminFetch('/api/admin/match-analytics', adminKey);

  if (!response.ok) {
    throw new Error('Failed to load match analytics.');
  }

  return (await response.json()) as AdminMatchAnalytics;
}

export async function getRevenue(adminKey: string): Promise<AdminRevenue> {
  const response = await adminFetch('/api/admin/revenue', adminKey);

  if (!response.ok) {
    throw new Error('Failed to load revenue.');
  }

  return (await response.json()) as AdminRevenue;
}

export async function getInterviewPracticeCost(adminKey: string): Promise<AdminInterviewPracticeCost> {
  const response = await adminFetch('/api/admin/interview-practice-cost', adminKey);

  if (!response.ok) {
    throw new Error('Failed to load interview practice cost.');
  }

  return (await response.json()) as AdminInterviewPracticeCost;
}

export async function listUnrecordedPayments(adminKey: string): Promise<AdminUnrecordedPayment[]> {
  const response = await adminFetch('/api/admin/unrecorded-payments', adminKey);

  if (!response.ok) {
    throw new Error('Failed to load unrecorded payments.');
  }

  return (await response.json()) as AdminUnrecordedPayment[];
}

export async function resolveUnrecordedPayment(adminKey: string, id: string): Promise<AdminUnrecordedPayment> {
  const response = await adminFetch(`/api/admin/unrecorded-payments/${id}/resolve`, adminKey, { method: 'POST' });

  if (!response.ok) {
    throw new Error('Failed to mark that payment resolved.');
  }

  return (await response.json()) as AdminUnrecordedPayment;
}

export async function getNavCounts(adminKey: string): Promise<AdminNavCounts> {
  const response = await adminFetch('/api/admin/nav-counts', adminKey);

  if (!response.ok) {
    throw new Error('Failed to load nav counts.');
  }

  return (await response.json()) as AdminNavCounts;
}

export async function listInbox(adminKey: string): Promise<InboxEntry[]> {
  const response = await adminFetch('/api/admin/inbox', adminKey);

  if (!response.ok) {
    throw new Error('Failed to load the inbox.');
  }

  return (await response.json()) as InboxEntry[];
}

export async function getUserDetail(adminKey: string, userId: string): Promise<AdminUserDetail> {
  const response = await adminFetch(`/api/admin/users/${userId}`, adminKey);

  if (!response.ok) {
    throw new Error('Failed to load that user.');
  }

  return (await response.json()) as AdminUserDetail;
}

export async function reviewDocument(
  adminKey: string,
  userId: string,
  documentId: string,
  request: ReviewDocumentRequest
): Promise<AdminDocument> {
  const response = await adminFetch(`/api/admin/users/${userId}/documents/${documentId}`, adminKey, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error('Failed to update that document.');
  }

  return (await response.json()) as AdminDocument;
}

// Catch-up for documents that were Approved before verified-data promotion
// existed (2026-08-16) — see the comment on the backend endpoint. Safe to
// call repeatedly.
export async function recomputeVerifiedData(adminKey: string, userId: string): Promise<AdminUserDetail> {
  const response = await adminFetch(`/api/admin/users/${userId}/recompute-verified-data`, adminKey, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error('Failed to recompute verified data.');
  }

  return (await response.json()) as AdminUserDetail;
}

export async function markProfileReviewed(adminKey: string, userId: string): Promise<AdminUserDetail> {
  const response = await adminFetch(`/api/admin/users/${userId}/mark-profile-reviewed`, adminKey, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error('Failed to mark this profile reviewed.');
  }

  return (await response.json()) as AdminUserDetail;
}

export async function markCvReviewed(adminKey: string, userId: string): Promise<AdminUserDetail> {
  const response = await adminFetch(`/api/admin/users/${userId}/mark-cv-reviewed`, adminKey, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error('Failed to mark this CV reviewed.');
  }

  return (await response.json()) as AdminUserDetail;
}

export async function deleteUser(adminKey: string, userId: string): Promise<void> {
  const response = await adminFetch(`/api/admin/users/${userId}`, adminKey, { method: 'DELETE' });

  if (!response.ok) {
    throw new Error('Failed to delete that account.');
  }
}

// Fresh SAS URL for a message's attachment, fetched on click — see
// MessagesEndpoints.cs's admin attachment endpoint. {id} in the proxy path
// is the userId (kept for route-shape consistency, unused by the backend
// call itself).
export async function fetchMessageAttachmentUrl(
  adminKey: string,
  userId: string,
  messageId: string
): Promise<string> {
  const response = await adminFetch(`/api/admin/users/${userId}/messages/${messageId}/attachment`, adminKey);

  if (!response.ok) {
    throw new Error('Failed to fetch attachment.');
  }

  const data = (await response.json()) as { url: string };
  return data.url;
}

export async function sendMessageToUser(
  adminKey: string,
  userId: string,
  request: SendMessageRequest
): Promise<{ sent: boolean }> {
  const response = await adminFetch(`/api/admin/users/${userId}/message`, adminKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error('Failed to send message.');
  }

  return (await response.json()) as { sent: boolean };
}
