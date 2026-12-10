import { expect, expectAccessible, signIn, test } from './support/fixtures';
import { asUser, latestDeletionLink, latestSignInCode, makeDeletionDue } from './support/api';

// Journey 9: delete the account (email confirmation, 7-day cooling-off);
// once the deletion is due, signing in finishes it and fails.
test('Account deletion: confirm by email, then signing in after the cooling-off fails', async ({ page, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/account/delete');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Privacy concerns' }).click();
  await page.getByRole('button', { name: 'Send confirmation email' }).click();
  await expect(page.getByText(/We've sent a confirmation link/)).toBeVisible();

  await page.goto(await latestDeletionLink(user.email));
  await page.getByPlaceholder('you@example.com').fill(user.email);
  await page.getByRole('button', { name: 'Confirm deletion' }).click();
  await expect(page.getByRole('heading', { name: 'Deletion scheduled' })).toBeVisible();

  // Confirming signs the account out everywhere.
  expect((await asUser(user, '/auth/me')).status).toBe(401);

  // Seven days later (made due by a test-only route), signing in fails.
  await makeDeletionDue(user.id);
  await page.goto('/signin');
  await page.getByPlaceholder('you@example.com').fill(user.email);
  await page.getByRole('button', { name: /sign-in link/i }).click();
  const codeBox = page.getByLabel('Or enter the 6-digit code from the email');
  await expect(codeBox).toBeVisible(); // the new code has been "sent"
  await codeBox.fill(await latestSignInCode(user.email));
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('This account was permanently deleted.')).toBeVisible();
});
