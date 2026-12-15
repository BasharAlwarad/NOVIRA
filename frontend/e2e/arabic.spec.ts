import { expect, expectAccessible, test } from './support/fixtures';

// Arabic pages (MVP plan §1.7): right-to-left layout, the language switch
// and the remembered choice. Grows with each stage (stage A: the home page).

test('the Arabic home page is right-to-left, fits the screen and passes axe', async ({ page }) => {
  const response = await page.goto('/ar');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { level: 1, name: /اعرف طريقك إلى ألمانيا/ })).toBeVisible();
  // Not indexed until the Arabic guides and hreflang links exist (stage C).
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expectAccessible(page);
});

test('the language switch goes both ways and is remembered', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByTestId('language-switch').filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/ar$/);

  // Arabic is remembered: the English home page now leads to the Arabic one,
  // pages without an Arabic version stay English.
  await page.goto('/');
  await expect(page).toHaveURL(/\/ar$/);
  await page.goto('/about');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('language-switch')).toHaveCount(0);

  await page.goto('/ar');
  await page.getByTestId('language-switch').filter({ visible: true }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const cookie = (await context.cookies()).find((c) => c.name === 'novira_lang');
  expect(cookie?.value).toBe('en');
});

test('without a choice, an Arabic browser still gets English (no guessing)', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'ar-EG', extraHTTPHeaders: { 'Accept-Language': 'ar-EG,ar;q=0.9' } });
  const page = await context.newPage();
  await page.goto(new URL('/', test.info().project.use.baseURL).toString());
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await context.close();
});
