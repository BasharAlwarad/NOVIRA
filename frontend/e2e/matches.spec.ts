import { cardWithButton, expect, expectAccessible, signIn, test, type TestData } from './support/fixtures';
import { asUser, DEFAULT_PROFILE, endTrial, registerPaidSession, sendCheckoutWebhook } from './support/api';
import { E2E_ADMIN_KEY } from './support/env';

// Journeys 2, 3 and 6: what a Free user sees, paying for Bronze, and a
// listing the admin approves reaching a matching user.

// These tests count the matches a user sees. Each viewport gets a field no
// other test uses (and with no related fields), so the phone and desktop
// copies of this file, which may run at the same time, and the other files'
// welding listings never show up in each other's counts.
const field = () => (test.info().project.name === 'desktop' ? 'scaffolding' : 'glazing');
const listingOptions = (options: Parameters<TestData['listing']>[0] = {}) => ({
  occupationField: field(),
  ...options,
});
const profile = () => ({ ...DEFAULT_PROFILE, occupationField: field() });

test('Free user after the trial: one open match per path, the rest locked', async ({ page, data }) => {
  for (let i = 0; i < 3; i++) await data.listing(listingOptions());
  const user = await data.user(profile());
  await endTrial(user);
  await signIn(page, user);

  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: /\[test\] Ausbildung/ })).toHaveCount(1);
  // One line instead of drawn locked cards (UI/UX peers study, 2026-12-23).
  await expect(page.getByTestId('locked-line')).toContainText('2 more matches here are locked.');
  // One primary action per card; "Not interested" waits in the ⋯ menu.
  await expect(page.getByRole('link', { name: 'View official page' })).toHaveClass(/bg-emerald-500/);
  await expect(page.getByRole('button', { name: 'Not interested' })).toHaveCount(0);
  await page.getByRole('button', { name: 'More actions' }).click();
  await expect(page.getByRole('menuitem', { name: 'Not interested' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByText(/Bronze free trial: \d+ days? left/)).toHaveCount(0);
  await expectAccessible(page);
});

// Matches page layout study (2026-12-22): one order for every plan —
// matches, then (Free) upgrade options, then the document nudge. List |
// Map switch (UI/UX peers study, 2026-12-23): the map is its own view,
// tall, following the path tab; List is the default.
test('List is the default; the Map view is tall, follows the path tab and lists the states', async ({ page, data }) => {
  for (const location of ['Munich', 'Munich', 'Berlin', 'Hamburg']) await data.listing(listingOptions({ location }));
  const y = async (locator: import('@playwright/test').Locator) => (await locator.boundingBox())!.y;
  const x = async (locator: import('@playwright/test').Locator) => (await locator.boundingBox())!.x;
  // Desktop sidebar (UI/UX peers study, 2026-12-23): from 1024px the upgrade
  // options and the document prompt sit right of the matches; phones keep
  // one column in the same order as before.
  const desktop = test.info().project.name === 'desktop';
  const expectBesideOrBelow = async (match: import('@playwright/test').Locator, aside: import('@playwright/test').Locator) => {
    if (desktop) expect(await x(aside)).toBeGreaterThan(await x(match));
    else expect(await y(match)).toBeLessThan(await y(aside));
  };
  const map = page.getByTestId('matches-map');
  const viewSwitch = page.getByRole('navigation', { name: 'Show matches as' });

  const free = await data.user(profile());
  await endTrial(free);
  await signIn(page, free);
  await page.goto('/matches');
  const firstMatch = page.getByRole('heading', { name: /\[test\] Ausbildung/ }).first();
  await expect(firstMatch).toBeVisible();
  await expect(viewSwitch.getByRole('link', { name: 'List' })).toHaveAttribute('aria-current', 'page');
  await expect(map).toHaveCount(0);
  const upgrade = page.getByText('Upgrade options', { exact: true });
  const nudge = page.getByText('Want more accurate matches?');
  await expectBesideOrBelow(firstMatch, upgrade);
  await expectBesideOrBelow(firstMatch, nudge);
  expect(await y(upgrade)).toBeLessThan(await y(nudge));
  if (desktop) {
    // The sidebar holds My plan too; the page is wider than the old 672px.
    expect(await x(page.getByTestId('my-plan-link'))).toBeGreaterThan(await x(firstMatch));
    expect((await page.getByTestId('matches-layout').boundingBox())!.width).toBeGreaterThan(900);
  }
  await expectAccessible(page);

  await viewSwitch.getByRole('link', { name: 'Map' }).click();
  await expect(page).toHaveURL(/view=map/);
  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(firstMatch).toHaveCount(0);
  const states = page.getByTestId('matches-map-states');
  await expect(states).toContainText('Bavaria: 2 matches');
  await expect(states).toContainText('Berlin: 1 match');
  await expect(states).toContainText('Hamburg: 1 match');
  const mapHeight = (await page.locator('.leaflet-container').boundingBox())!.height;
  expect(mapHeight).toBeGreaterThanOrEqual(Math.max(320, page.viewportSize()!.height * 0.55));
  await expectAccessible(page);

  // The path tab applies to the map too: no University matches here.
  await page.getByRole('link', { name: /^University/ }).click();
  await expect(page).toHaveURL(/section=University.*view=map|view=map.*section=University/);
  await expect(page.getByTestId('matches-map-empty')).toBeVisible();

  await page.context().clearCookies();
  const bronze = await data.paidUser('Tier1', profile());
  await signIn(page, bronze);
  await page.goto('/matches');
  await expect(firstMatch).toBeVisible();
  await expect(page.getByText('Upgrade options', { exact: true })).toHaveCount(0);
  await expectBesideOrBelow(firstMatch, nudge);
  await expect(page.getByRole('combobox')).toBeVisible(); // status filter, List view only
  await viewSwitch.getByRole('link', { name: 'Map' }).click();
  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveCount(0);
  await expectAccessible(page);
  await viewSwitch.getByRole('link', { name: 'List' }).click();
  await expect(firstMatch).toBeVisible();
});

// MVP §1.9: a profile with no matches says why, with a way to change it.
test('No matches: the page says why (no listings in the field, or none fits the answers)', async ({ page, data }) => {
  const user = await data.user(profile());
  await signIn(page, user);
  await page.goto('/matches');
  const reason = page.getByTestId('no-matches-reason');
  await expect(reason).toContainText(/We don't have any approved opportunities in .+ yet/);
  await expect(reason.getByRole('link', { name: 'Edit your answers' })).toHaveAttribute('href', '/assessment/edit');
  await expectAccessible(page);

  // A listing in the field that asks for a degree (the profile: high school).
  await data.listing(listingOptions({ minEducationLevel: 'Bachelors' }));
  const other = await data.user(profile());
  await endTrial(other);
  await signIn(page, other);
  await page.goto('/matches');
  await expect(page.getByTestId('no-matches-reason')).toContainText(/We have 1 opportunity in .+, but none is open to you right now: it asks for a higher level of education/);

  // The same in Arabic (last: visiting /ar remembers the language).
  await page.goto('/ar/matches');
  await expect(reason).toContainText('لدينا فرص في مجال');
  await expect(reason.getByRole('link', { name: 'تعديل إجاباتك' })).toHaveAttribute('href', '/ar/assessment/edit');
  await expectAccessible(page);
});

test('During the trial every match is open, with the days left', async ({ page, data }) => {
  for (let i = 0; i < 2; i++) await data.listing(listingOptions());
  const user = await data.user(profile());
  await signIn(page, user);

  await page.goto('/matches');
  await expect(page.getByText(/Bronze free trial: 14 days left/)).toBeVisible();
  await expect(page.getByRole('heading', { name: /\[test\] Ausbildung/ })).toHaveCount(2);
  await expect(page.getByTestId('locked-line')).toHaveCount(0);
});

test('Paying for Bronze opens every match (checkout link, redirect and webhook)', async ({ page, data }) => {
  for (let i = 0; i < 3; i++) await data.listing(listingOptions());
  const user = await data.user(profile());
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
  await expect(page.getByTestId('locked-line')).toHaveCount(0);

  // Recorded once, whichever of the two arrived first.
  const purchases = await (await asUser(user, '/purchases')).json();
  expect(purchases).toHaveLength(1);
});

test('A listing the admin approves in the admin page appears for a matching user', async ({ page, data }) => {
  const listing = await data.listing(listingOptions({ approve: false }));
  const user = await data.user(profile());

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

test('Bulk review: filter, select, approve some and deny the rest; approved ones reach a matching user', async ({ page, data }) => {
  const tag = Math.random().toString(36).slice(2, 8);
  const [a, b, c] = await Promise.all(
    ['A', 'B', 'C'].map((n) => data.listing(listingOptions({ approve: false, title: `[test] Bulk ${tag} ${n}` }))),
  );
  const user = await data.user(profile());

  await page.goto('/');
  await page.evaluate((key) => sessionStorage.setItem('novira.admin.key', key), E2E_ADMIN_KEY);
  await page.goto('/admin/opportunities');
  await page.getByRole('searchbox', { name: 'Search title, provider or place' }).fill(`Bulk ${tag}`);
  await expect(page.getByTestId('admin-listing-row')).toHaveCount(3);

  const bar = page.getByTestId('bulk-action-bar');
  await bar.getByRole('checkbox').check();
  await expect(bar.getByText('3 selected')).toBeVisible();
  await page.getByRole('checkbox', { name: `Select ${c.title}` }).uncheck();
  await expect(bar.getByText('2 selected')).toBeVisible();
  await expectAccessible(page);

  page.once('dialog', (dialog) => dialog.accept());
  await bar.getByRole('button', { name: 'Approve selected' }).click();
  await expect(page.getByRole('status')).toHaveText('Approved 2.');
  await expect(page.getByTestId('admin-listing-row')).toHaveCount(1); // A and B left the Pending tab

  await page.getByRole('checkbox', { name: `Select ${c.title}` }).check();
  page.once('dialog', (dialog) => dialog.accept());
  await bar.getByRole('button', { name: 'Deny selected' }).click();
  await expect(page.getByRole('status')).toHaveText('Denied 1.');
  await expect(page.getByTestId('admin-listing-row')).toHaveCount(0);

  await signIn(page, user);
  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: a.title })).toBeVisible();
  await expect(page.getByRole('heading', { name: b.title })).toBeVisible();
  await expect(page.getByRole('heading', { name: c.title })).toHaveCount(0);
});
