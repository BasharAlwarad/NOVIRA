import type { EmailCategory, EmailPreferences } from '@/lib/contracts/email-preferences';

async function readError(response: Response, fallback: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return new Error(body?.message ?? fallback);
}

// Signed in (/account).
export async function getAccountEmailPreferences(): Promise<EmailPreferences> {
  const response = await fetch('/api/account/email-preferences');
  if (!response.ok) throw await readError(response, 'Could not load your email settings.');
  return (await response.json()) as EmailPreferences;
}

export async function saveAccountEmailPreferences(off: EmailCategory[]): Promise<EmailPreferences> {
  const response = await fetch('/api/account/email-preferences', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ off }),
  });
  if (!response.ok) throw await readError(response, 'Could not save your email settings.');
  return (await response.json()) as EmailPreferences;
}

// From the link in an email (/email-preferences?token=…), no sign-in.
export async function getEmailPreferencesByToken(token: string): Promise<EmailPreferences> {
  const response = await fetch(`/api/email-preferences?token=${encodeURIComponent(token)}`);
  if (!response.ok) throw await readError(response, 'Could not load your email settings.');
  return (await response.json()) as EmailPreferences;
}

export async function saveEmailPreferencesByToken(token: string, off: EmailCategory[]): Promise<EmailPreferences> {
  const response = await fetch('/api/email-preferences', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, off }),
  });
  if (!response.ok) throw await readError(response, 'Could not save your email settings.');
  return (await response.json()) as EmailPreferences;
}
