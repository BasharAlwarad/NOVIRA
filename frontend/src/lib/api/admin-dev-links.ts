export class AdminUnauthorizedError extends Error {
  constructor() {
    super('Unauthorized.');
    this.name = 'AdminUnauthorizedError';
  }
}

export interface DevMagicLink {
  email: string;
  verifyUrl: string;
  // The 6-digit sign-in code from the same email (added 2026-12-06).
  code: string;
  createdAt: string;
}

// Mirrors backend/Services/DevMagicLinkStore.cs — only ever has data when
// the backend is running in Development (the endpoint itself doesn't exist
// otherwise, see Program.cs's own IsDevelopment() gate).
export async function listDevMagicLinks(adminKey: string): Promise<DevMagicLink[]> {
  const response = await fetch('/api/admin/dev-magic-links', {
    headers: { 'X-Admin-Key': adminKey },
  });

  if (response.status === 401) {
    throw new AdminUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Failed to load recent magic links.');
  }

  return (await response.json()) as DevMagicLink[];
}

export interface DevDeletionLink {
  email: string;
  confirmUrl: string;
  createdAt: string;
}

// Mirrors backend/Services/DevDeletionLinkStore.cs — same dev-only shape as
// listDevMagicLinks above, for the account-deletion confirm link instead of
// the sign-in link (added 2026-11-26, full-app QA pass).
export async function listDevDeletionLinks(adminKey: string): Promise<DevDeletionLink[]> {
  const response = await fetch('/api/admin/dev-deletion-links', {
    headers: { 'X-Admin-Key': adminKey },
  });

  if (response.status === 401) {
    throw new AdminUnauthorizedError();
  }
  if (!response.ok) {
    throw new Error('Failed to load recent deletion links.');
  }

  return (await response.json()) as DevDeletionLink[];
}
