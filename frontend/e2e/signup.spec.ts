import { expect, expectAccessible, test } from './support/fixtures';
import { admin, DEFAULT_PROFILE, latestSignInCode, newEmail } from './support/api';
import { answerAssessment } from './support/assessment';

// Journey 1: assessment → result page → sign in with the emailed code → matches.
test('assessment, result, sign-in by code, matches', async ({ page, data }) => {
  const listing = await data.listing();
  const email = newEmail();

  await page.goto('/assessment');
  await expectAccessible(page);

  await answerAssessment(page);
  await expect(page.getByText('Ready to see the actual opportunities?')).toBeVisible();
  // §1.6 item 6: guides for the Ausbildung path; welding isn't regulated, so no recognition guide.
  await expect(page.getByTestId('result-guides').getByRole('listitem')).toHaveText([
    'Ausbildung in Germany from Egypt',
    'The German level you need',
    'How to spot a fake Germany job offer',
  ]);
  await expectAccessible(page);

  await page.getByPlaceholder('you@example.com').fill(email);
  await page.getByRole('button', { name: 'Send me a sign-in link' }).click();
  const codeBox = page.getByLabel('Or enter the 6-digit code from the email');
  await expect(codeBox).toBeVisible();

  await codeBox.fill(await latestSignInCode(email));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page).toHaveURL(/\/matches/);
  await data.trackSignedIn(page);
  // The profile from the assessment reached the account: the welding listing matches.
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible();
  await expect(page.getByText(/Bronze free trial: 14 days left/)).toBeVisible();
  await expectAccessible(page);
});

// Found live 2026-12-21: /signin sent the assessment left in this browser
// and it replaced the account's own answers (six test personas ended up
// with one leftover profile). An existing account keeps its answers.
test('signing in on /signin keeps the answers an account already has', async ({ page, data }) => {
  const existing = await data.user({ ...DEFAULT_PROFILE, occupationField: 'nursing' });

  await page.goto('/assessment');
  await answerAssessment(page); // someone else's answers (welding) now in this browser

  await page.goto('/signin');
  await page.getByPlaceholder('you@example.com').fill(existing.email);
  await page.getByRole('button', { name: 'Send me a sign-in link' }).click();
  const codeBox = page.getByLabel('Or enter the 6-digit code from the email');
  await expect(codeBox).toBeVisible();
  await codeBox.fill(await latestSignInCode(existing.email));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).not.toHaveURL(/\/signin/);

  const stored = (await (await admin(`/admin/users/${existing.id}`)).json()) as { occupationField: string };
  expect(stored.occupationField).toBe('nursing');
});
