import { cardWithButton, expect, test } from './support/fixtures';
import { asUser, fillCvDetails, latestSignInCode, newEmail, registerPaidSession, sendCheckoutWebhook, userIdForSession } from './support/api';
import { answerAssessment } from './support/assessment';
import { FRONTEND_URL } from './support/env';

// MVP plan §1.9: one person's whole way through, in one browser session:
// assessment → sign-in by code → free trial → paying for Silver (checkout
// link, redirect, webhook) → a CV request for a match. The other specs
// cover each step in depth; this one checks they connect.
test('MVP journey: assessment, sign-in, trial, Silver payment, CV request', async ({ page, data }) => {
  test.slow(); // one long journey
  const listing = await data.listing();
  const email = newEmail();

  // 1. Assessment and result.
  await page.goto('/assessment');
  await answerAssessment(page);
  await expect(page.getByText('Ready to see the actual opportunities?')).toBeVisible();

  // 2. Sign in with the emailed code; the assessment becomes the profile.
  await page.getByPlaceholder('you@example.com').fill(email);
  await page.getByRole('button', { name: 'Send me a sign-in link' }).click();
  const codeBox = page.getByLabel('Or enter the 6-digit code from the email');
  await expect(codeBox).toBeVisible(); // the email has gone out
  await codeBox.fill(await latestSignInCode(email));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/matches/);
  await data.trackSignedIn(page);

  // 3. The trial: every match open, with the days left.
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible();
  await expect(page.getByText(/Bronze free trial: 14 days left/)).toBeVisible();

  // 4. Silver through the pay button: our checkout redirect (Stripe's own
  // page isn't opened), the return to /account and the webhook.
  const token = (await page.context().cookies(FRONTEND_URL)).find((c) => c.name === 'novira_session')!.value;
  const user = { id: await userIdForSession(token), email, token };
  await page.goto('/plans/tier-2');
  const payLink = page.getByRole('link', { name: 'Unlock — €20/month' }).first();
  const checkout = await page.request.get(new URL((await payLink.getAttribute('href'))!, page.url()).toString(), { maxRedirects: 0 });
  expect(checkout.status()).toBe(302);
  expect(new URL(checkout.headers()['location']).searchParams.get('client_reference_id')).toBe(user.id);

  const sessionId = await registerPaidSession(user, 'Tier2');
  await page.goto(`/account?checkout_session=${sessionId}&tier=Tier2`);
  await expect(page).toHaveURL(/\/account$/); // the return was handled
  expect((await sendCheckoutWebhook(sessionId)).status).toBe(200);
  const account = (await (await asUser(user, '/account')).json()) as { effectiveTier: string };
  expect(account.effectiveTier).toBe('Tier2');

  // 5. A CV for the match (Silver).
  await fillCvDetails(user);
  await page.goto('/matches');
  await cardWithButton(page, listing.title, 'Request a CV for this match')
    .getByRole('button', { name: 'Request a CV for this match' })
    .click();
  await expect(page.getByText("CV requested — we'll review your profile and be in touch")).toBeVisible();
});
