import { createHmac, randomUUID } from 'node:crypto';
import { BACKEND_URL, E2E_ADMIN_KEY, E2E_WEBHOOK_SECRET } from './env';

// Direct calls to the test backend (:5081) for setup and cleanup — what a
// journey isn't about (making a listing, paying, approving) happens here,
// so each test only clicks through the part it checks.

export type TestUser = { id: string; email: string; token: string };

export type Profile = Record<string, unknown>;

export const DEFAULT_PROFILE: Profile = {
  country: 'egypt',
  age: '18-24',
  highestEducation: 'HighSchool',
  occupationField: 'welding',
  workExperience: 'LessThanTwoYears',
  desiredPath: 'Ausbildung',
  germanLevel: 'B1',
  englishLevel: 'Intermediate',
  languageCertificate: 'None',
  passportStatus: 'Yes',
  germanyConnection: ['None'],
  financialSituation: 'Unsure',
  startTimeline: 'AsSoonAsPossible',
  regionFlexibility: 'OpenToAnyRegion',
};

export const newEmail = () => `e2e-${randomUUID().slice(0, 12)}@example.com`;

async function call(path: string, init: RequestInit & { admin?: boolean; token?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (init.admin) headers.set('X-Admin-Key', E2E_ADMIN_KEY);
  if (init.token) headers.set('X-Session-Token', init.token);
  return fetch(`${BACKEND_URL}${path}`, { ...init, headers });
}

async function json<T>(response: Response, what: string): Promise<T> {
  if (!response.ok) throw new Error(`${what}: HTTP ${response.status} ${await response.text()}`);
  return (await response.json()) as T;
}

export const admin = (path: string, init: RequestInit = {}) => call(path, { ...init, admin: true });
export const asUser = (user: TestUser | string, path: string, init: RequestInit = {}) =>
  call(path, { ...init, token: typeof user === 'string' ? user : user.token });

/** The sign-in code the stand-in "emailed" most recently to this address. */
export async function latestSignInCode(email: string): Promise<string> {
  const links = await json<{ email: string; code: string }[]>(await admin('/admin/dev-magic-links'), 'dev links');
  const entry = links.find((l) => l.email === email);
  if (!entry) throw new Error(`No sign-in code for ${email}`);
  return entry.code;
}

export async function userIdForSession(token: string): Promise<string> {
  return (await json<{ id: string }>(await asUser(token, '/auth/me'), 'auth/me')).id;
}

/** Signs a new @example.com user up through the API (link request + code). */
export async function signUp(profile: Profile = DEFAULT_PROFILE): Promise<TestUser> {
  const email = newEmail();
  await json(await call('/auth/request-link', { method: 'POST', body: JSON.stringify({ email, profile }) }), 'request-link');
  const code = await latestSignInCode(email);
  const { sessionToken } = await json<{ sessionToken: string }>(
    await call('/auth/verify', { method: 'POST', body: JSON.stringify({ email, code }) }),
    'verify',
  );
  return { id: await userIdForSession(sessionToken), email, token: sessionToken };
}

const PRICES: Record<string, number> = { Tier1: 5, Tier2: 20 };

/** Stripe "knows" a paid checkout for this user; returns its session id. */
export async function registerPaidSession(user: TestUser, tier: 'Tier1' | 'Tier2'): Promise<string> {
  const id = `cs_test_e2e_${randomUUID().replaceAll('-', '')}`;
  await json(
    await admin('/dev/fake-stripe/sessions', {
      method: 'POST',
      body: JSON.stringify({
        id,
        payment_status: 'paid',
        amount_total: PRICES[tier] * 100,
        currency: 'eur',
        client_reference_id: user.id,
        metadata: { novira_tier: tier, novira_kind: 'access' },
      }),
    }),
    'fake stripe session',
  );
  return id;
}

/** Sends checkout.session.completed signed like Stripe does. */
export async function sendCheckoutWebhook(sessionId: string): Promise<Response> {
  const body = JSON.stringify({
    id: `evt_e2e_${randomUUID()}`,
    type: 'checkout.session.completed',
    data: { object: { id: sessionId, payment_status: 'paid' } },
  });
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', E2E_WEBHOOK_SECRET).update(`${t}.${body}`).digest('hex');
  return call('/stripe/webhook', { method: 'POST', body, headers: { 'Stripe-Signature': `t=${t},v1=${v1}` } });
}

/** Pays for a plan the way a real checkout ends: Stripe's webhook. */
export async function pay(user: TestUser, tier: 'Tier1' | 'Tier2') {
  const response = await sendCheckoutWebhook(await registerPaidSession(user, tier));
  if (!response.ok) throw new Error(`webhook: HTTP ${response.status}`);
}

export type ListingOptions = {
  occupationField?: string;
  title?: string;
  location?: string;
  deadline?: string | null;
  approve?: boolean;
  minEducationLevel?: string;
};

/** A "[test]" Ausbildung listing, created like an admin would (lands Pending). */
export async function createListing(options: ListingOptions = {}): Promise<{ id: string; title: string }> {
  const title = options.title ?? `[test] Ausbildung Schweißer ${randomUUID().slice(0, 6)}`;
  const created = await json<{ id: string }>(
    await admin('/admin/opportunities', {
      method: 'POST',
      body: JSON.stringify({
        title,
        provider: '[test] Metallbau GmbH',
        path: 'Ausbildung',
        location: options.location ?? 'Berlin',
        description: '[test] A listing made by the browser tests.',
        sourceUrl: 'https://example.com/test-listing',
        occupationField: options.occupationField ?? 'welding',
        requiresCertifiedLanguageProof: false,
        minEducationLevel: options.minEducationLevel ?? null,
        applicationDeadline: options.deadline ?? null,
      }),
    }),
    'create listing',
  );
  if (options.approve !== false) await approveListing(created.id);
  return { id: created.id, title };
}

export async function approveListing(id: string) {
  await json(await admin(`/admin/opportunities/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'Approved' }) }), 'approve listing');
}

export async function cleanup(userIds: string[], opportunityIds: string[]) {
  const result = await json<{ usersLeft: number; listingsLeft: number }>(
    await admin('/dev/test-data/cleanup', { method: 'POST', body: JSON.stringify({ userIds, opportunityIds }) }),
    'cleanup',
  );
  if (result.usersLeft !== 0 || result.listingsLeft !== 0) {
    throw new Error(`Cleanup left ${result.usersLeft} users and ${result.listingsLeft} listings`);
  }
}

/** Ends the user's free trial now (stand-in-only test route). */
export async function endTrial(user: TestUser) {
  await json(await admin(`/dev/test-data/end-trial/${user.id}`, { method: 'POST' }), 'end trial');
}

/** Asks for a new sign-in email for an existing user; returns its link (the stand-in "sends" it). */
export async function requestSignInLink(email: string): Promise<string> {
  await json(await call('/auth/request-link', { method: 'POST', body: JSON.stringify({ email }) }), 'request-link');
  const links = await json<{ email: string; verifyUrl: string }[]>(await admin('/admin/dev-magic-links'), 'dev links');
  const entry = links.find((l) => l.email === email);
  if (!entry) throw new Error(`No sign-in link for ${email}`);
  return entry.verifyUrl;
}

/** Makes a confirmed deletion due now, skipping the 7-day cooling-off (stand-in-only test route). */
export async function makeDeletionDue(userId: string) {
  await json(await admin(`/dev/test-data/deletion-due/${userId}`, { method: 'POST' }), 'deletion due');
}

/** The deletion confirmation link the stand-in "emailed" most recently. */
export async function latestDeletionLink(email: string): Promise<string> {
  const links = await json<{ email: string; confirmUrl: string }[]>(await admin('/admin/dev-deletion-links'), 'dev deletion links');
  const entry = links.find((l) => l.email === email);
  if (!entry) throw new Error(`No deletion link for ${email}`);
  return entry.confirmUrl;
}

/** The admin's review decision on a user's document. */
export async function reviewDocument(userId: string, documentId: string, status: 'Approved' | 'Denied') {
  await json(
    await admin(`/admin/users/${userId}/documents/${documentId}`, { method: 'PATCH', body: JSON.stringify({ status, note: null }) }),
    'review document',
  );
}

export async function myDocuments(user: TestUser): Promise<{ id: string; name: string; reviewStatus: string; aiVerificationStatus: string }[]> {
  return json(await asUser(user, '/documents'), 'documents');
}

/** Fills in the user's CV details (the intake form) with made-up "[test]" data. */
export async function fillCvDetails(user: TestUser) {
  await json(
    await asUser(user, '/intake', {
      method: 'PUT',
      body: JSON.stringify({
        fullName: 'Test Person',
        phoneNumber: null,
        address: 'Cairo',
        dateOfBirth: null,
        summary: '[test] Welder with two years of workshop experience.',
        experience: [],
        education: [],
        technicalSkills: 'MAG welding',
        drivingLicence: false,
        certifications: null,
        hobbies: null,
      }),
    }),
    'save CV details',
  );
}

/** The admin generates the CV and cover letter (stand-in AI) and delivers them. */
export async function generateAndDeliverCv(userId: string) {
  const requests = await json<{ id: string; userId: string }[]>(await admin('/admin/cv-requests'), 'cv requests');
  const request = requests.find((r) => r.userId === userId);
  if (!request) throw new Error(`No CV request for ${userId}`);
  await json(await admin(`/admin/cv-requests/${request.id}/generate`, { method: 'POST' }), 'generate CV');
  await json(await admin(`/admin/cv-requests/${request.id}/deliver`, { method: 'POST' }), 'deliver CV');
}
