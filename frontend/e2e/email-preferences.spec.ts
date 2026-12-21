import { admin } from './support/api';
import { expect, expectAccessible, signIn, test } from './support/fixtures';

// G6 notification emails: the unsubscribe link in an email works without
// signing in, and the "Emails" card on /account/plan shows and changes the
// same settings.
type FakeEmail = { subject: string; html: string; headers: Record<string, string> | null };

test('The unsubscribe link from an email and the account card change the same settings', async ({ page, browser, data }) => {
  const user = await data.paidUser('Tier1');

  // Bronze lasts a month: four weeks on, the "plan ends soon" reminder is due.
  const asOf = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString();
  const run = await admin(`/admin/reminders/run?userId=${user.id}&asOf=${encodeURIComponent(asOf)}`, { method: 'POST' });
  expect(run.ok).toBe(true);

  const mails = (await (await admin(`/dev/fake-email?to=${encodeURIComponent(user.email)}`)).json()) as FakeEmail[];
  const mail = mails.find((m) => m.subject === 'Your NOVIRA plan ends soon');
  expect(mail, 'the plan-ending email').toBeTruthy();
  expect(mail!.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
  const link = /href="([^"]*\/email-preferences\?[^"]+)"/.exec(mail!.html)?.[1].replaceAll('&amp;', '&');
  expect(link).toBeTruthy();
  const { pathname, search } = new URL(link!);

  // Opened from the email, not signed in. Opening alone changes nothing.
  const fromEmail = await browser.newContext();
  const emailPage = await fromEmail.newPage();
  await emailPage.goto(`${pathname}${search}`);
  await expect(emailPage.getByText(`${user.email[0]}•••@example.com`)).toBeVisible();
  await expect(emailPage.getByRole('switch', { name: /Your plan is ending/ })).toBeChecked();
  await expectAccessible(emailPage);

  await emailPage.getByRole('button', { name: /Unsubscribe from “Your plan is ending”/ }).click();
  await expect(emailPage.getByRole('status')).toContainText('you won’t get “Your plan is ending” emails');
  await expect(emailPage.getByRole('switch', { name: /Your plan is ending/ })).not.toBeChecked();

  // A changed link is refused.
  await emailPage.goto(`${pathname}${search.replace('token=', 'token=x')}`);
  await expect(emailPage.getByText('This link is not valid')).toBeVisible();
  await fromEmail.close();

  // The account card shows the change, and saves its own.
  await signIn(page, user);
  await page.goto('/account/plan');
  const card = page.getByTestId('email-preferences');
  await expect(card.getByRole('switch', { name: /Your plan is ending/ })).not.toBeChecked();
  await card.getByRole('switch', { name: /New matches each week/ }).click();
  await expect(card.getByRole('status')).toHaveText('Saved');
  await expectAccessible(page);

  await page.reload();
  await expect(card.getByRole('switch', { name: /New matches each week/ })).not.toBeChecked();
  await expect(card.getByRole('switch', { name: /CV and cover letter ready/ })).toBeChecked();

  // The same card in Arabic.
  await page.goto('/ar/account/plan');
  await expect(card.getByRole('heading', { name: 'رسائل البريد الإلكتروني' })).toBeVisible();
  await expect(card.getByRole('switch', { name: /فرص جديدة كل أسبوع/ })).not.toBeChecked();
  await expectAccessible(page);
});
