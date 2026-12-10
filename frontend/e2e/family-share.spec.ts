import { expect, expectAccessible, signIn, test } from './support/fixtures';

// Journey 8: the read-only family link opens the plan; turning it off ends it.
test('Family share link opens, and stops working once turned off', async ({ page, browser, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/my-plan');
  await expectAccessible(page);
  await page.getByTestId('family-share-create').click();
  const url = await page.getByTestId('family-share-url').inputValue();
  expect(url).toMatch(/\/family\//);

  // A relative opens it in their own browser, not signed in.
  const family = await browser.newContext();
  const familyPage = await family.newPage();
  await familyPage.goto(url);
  await expect(familyPage.getByTestId('family-steps')).toBeVisible();
  await expect(familyPage.getByText(user.email)).toHaveCount(0); // no email on the shared page
  await expectAccessible(familyPage);

  await page.getByTestId('family-share-off').click();
  await expect(page.getByTestId('family-share-create')).toBeVisible();

  await familyPage.reload();
  await expect(familyPage.getByTestId('family-unavailable')).toBeVisible();
  await family.close();
});
