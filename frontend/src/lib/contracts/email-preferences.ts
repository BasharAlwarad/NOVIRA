// G6 notification emails (backend Endpoints/EmailPreferencesEndpoints.cs).
// The types a user can turn off; everything not in `off` is sent.
export const EMAIL_CATEGORIES = ['AccessExpiry', 'PaymentProblem', 'CvDelivered', 'WeeklyDigest'] as const;
export type EmailCategory = (typeof EMAIL_CATEGORIES)[number];

export interface EmailPreferences {
  // The full address on /account; masked ("a•••@example.com") on the
  // unsubscribe page, which anyone holding the link can open.
  email: string;
  off: EmailCategory[];
}

export function isEmailCategory(value: string | null | undefined): value is EmailCategory {
  return (EMAIL_CATEGORIES as readonly string[]).includes(value ?? '');
}
