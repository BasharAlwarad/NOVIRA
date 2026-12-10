import { cardWithButton, expect, expectAccessible, signIn, test } from './support/fixtures';
import { asUser, endTrial, registerPaidSession, sendCheckoutWebhook } from './support/api';
import { E2E_ADMIN_KEY } from './support/env';

// Journeys 2, 3 and 6: what a Free user sees, paying for Bronze, and a
// listing the admin approves reaching a matching user.

test('Free user after the trial: one open match per path, the rest locked', async ({ page, data }) => {
  for (let i = 0; i < 3; i++) await data.listing();
  const user = await data.user();
  await endTrial(user);
  await signIn(page, user);

  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: /\[test\] Ausbildung/ })).toHaveCount(1);
  await expect(page.getByText('Unlock to see this match').first()).toBeVisible();
  await expect(page.getByText(/more matches? here (is|are) locked/)).toBeVisible();
  await expect(page.getByText(/Bronze free trial: \d+ days? left/)).toHaveCount(0);
  await expectAccessible(page);
});

test('During the trial every match is open, with the days left', async ({ page, data }) => {
  for (let i = 0; i < 2; i++) await data.listing();
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/matches');
  await expect(page.getByText(/Bronze free trial: 14 days left/)).toBeVisible();
  await expect(page.getByRole('heading', { name: /\[test\] Ausbildung/ })).toHaveCount(2);
  await expect(page.getByText('Unlock to see this match')).toHaveCount(0);
});

test('Paying for Bronze opens every match (checkout link, redirect and webhook)', async ({ page, data }) => {
  for (let i = 0; i < 3; i++) await data.listing();
  const user = await data.user();
  await endTrial(user);
  await signIn(page, user);

  // The pay button goes through /api/checkout, which sends the browser to
  // Stripe with the user's id attached. Stripe's own page is never opened:
  // the redirect is read, not followed.
  await page.goto('/plans/tier-1');
  await expectAccessible(page);
  const payLink = page.getByRole('link', { name: 'Get Bronze — €5/month' }).first();
  const checkout = await page.request.get(new URL((await payLink.getAttribute('href'))!, page.url()).toString(), { maxRedirects: 0 });
  expect(checkout.status()).toBe(302);
  const stripeUrl = new URL(checkout.headers()['location']);
  expect(stripeUrl.pathname).toBe('/test_e2e_tier1');
  expect(stripeUrl.searchParams.get('client_reference_id')).toBe(user.id);

  // Stripe sends the user back with the session id, and calls the webhook.
  const sessionId = await registerPaidSession(user, 'Tier1');
  await page.goto(`/account?checkout_session=${sessionId}&tier=Tier1`);
  await expect(page.getByText(/Bronze/).first()).toBeVisible();
  expect((await sendCheckoutWebhook(sessionId)).status).toBe(200);

  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: /\[test\] Ausbildung/ })).toHaveCount(3);
  await expect(page.getByText('Unlock to see this match')).toHaveCount(0);

  // Recorded once, whichever of the two arrived first.
  const purchases = await (await asUser(user, '/purchases')).json();
  expect(purchases).toHaveLength(1);
});

test('A listing the admin approves in the admin page appears for a matching user', async ({ page, data }) => {
  const listing = await data.listing({ approve: false });
  const user = await data.user();

  // User: a Pending listing isn't shown.
  await signIn(page, user);
  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: /^Your matches: \d+/ }) /* loaded */).toBeVisible();
  await expect(page.getByRole('heading', { name: listing.title })).toHaveCount(0);

  // Admin: approve it on the Pending tab.
  await page.goto('/');
  await page.evaluate((key) => sessionStorage.setItem('novira.admin.key', key), E2E_ADMIN_KEY);
  await page.goto('/admin/opportunities');
  await cardWithButton(page, listing.title, 'Approve').getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.getByText(listing.title)).toHaveCount(0); // left the Pending tab

  // User: it's there now.
  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible();
});
