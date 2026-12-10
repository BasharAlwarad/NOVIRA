import { cardWithButton, expect, expectAccessible, signIn, test } from './support/fixtures';
import { fillCvDetails, generateAndDeliverCv } from './support/api';

// Journeys 5 and 7: Silver's CV per match and interview practice (both
// with the stand-in AI), and the locked view for Free.

test('Silver: request a CV for a match, the admin delivers it, the user downloads it', async ({ page, data }) => {
  const listing = await data.listing();
  const user = await data.paidUser('Tier2');
  await fillCvDetails(user);
  await signIn(page, user);

  await page.goto('/matches');
  await cardWithButton(page, listing.title, 'Request a CV for this match')
    .getByRole('button', { name: 'Request a CV for this match' })
    .click();
  await expect(page.getByText("CV requested — we'll review your profile and be in touch")).toBeVisible();

  await generateAndDeliverCv(user.id);

  await page.goto('/account/messages');
  const attachment = page.getByRole('link', { name: new RegExp(`CV - ${listing.title.replace(/[[\]]/g, '\\$&')}`) });
  await expect(attachment).toBeVisible();
  const href = await attachment.getAttribute('href');
  const response = await page.request.get(new URL(href!, page.url()).toString());
  expect(response.status()).toBe(200);
  expect((await response.body()).subarray(0, 4).toString()).toBe('%PDF');
  await expectAccessible(page);
});

test('Silver: interview practice gives feedback', async ({ page, data }) => {
  const user = await data.paidUser('Tier2');
  await signIn(page, user);

  await page.goto('/interview-practice');
  await expectAccessible(page);
  await page.getByTestId('practice-answer').fill(
    'Ich heiße Test. Ich komme aus Kairo und möchte eine Ausbildung als Schweißer machen, weil ich gern mit Metall arbeite.',
  );
  await page.getByTestId('practice-submit').click();
  await expect(page.getByTestId('practice-improved')).toBeVisible();
  await expect(page.getByText('[test]').first()).toBeVisible(); // the stand-in, not a paid call
  await expect(page.getByTestId('practice-left')).toContainText('9 of 10');
});

test('Free: interview practice is locked', async ({ page, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/interview-practice');
  await expect(page.getByTestId('practice-locked')).toBeVisible();
  await expect(page.getByTestId('practice-submit')).toHaveCount(0);
  await expectAccessible(page);
});
