import { expect, expectAccessible, test } from './support/fixtures';
import { latestSignInCode, newEmail } from './support/api';
import { QUESTIONS_AR, WIZARD_MESSAGES } from '../src/lib/i18n/messages/assessment';
import { OCCUPATION_FIELDS_AR } from '../src/lib/i18n/messages/occupation-fields';
import { RESULT_MESSAGES } from '../src/lib/i18n/messages/result';
import { SIGNIN_MESSAGES, SIGNUP_PROMPT_MESSAGES } from '../src/lib/i18n/messages/signin';
import { ARABIC_LINK_TEXT } from '../src/lib/i18n/messages/chrome';
import { TIER1_PAGE, TIER2_PAGE, TIER3_PAGE } from '../src/lib/i18n/messages/plan-pages';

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

// Stage B: the assessment, result, sign-in and plan pages in Arabic.

// The English journey's answers (signup.spec.ts), by question id and value,
// with another field: the parallel /matches tests use welding listings.
const ARABIC_RUN: [string, string][] = [
  ['country', 'egypt'],
  ['age', '18-24'],
  ['highestEducation', 'high-school'],
  ['occupationField', 'electrician'],
  ['workExperience', 'less-than-2-years'],
  ['desiredPath', 'ausbildung'],
  ['germanLevel', 'b1'],
  ['englishLevel', 'intermediate'],
  ['languageCertificate', 'none'],
  ['passportStatus', 'yes'],
  ['germanyConnection', 'none'],
  ['financialSituation', 'unsure'],
  ['startTimeline', 'asap'],
  ['regionFlexibility', 'open-to-any-region'],
];

async function expectRtlAndFits(page: import('@playwright/test').Page) {
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test('a full assessment in Arabic, the Arabic result, and sign-in by code', async ({ page, data }) => {
  const listing = await data.listing({ occupationField: 'electrician', title: `[test] Elektroniker ${Date.now()}` });
  const email = newEmail();
  const w = WIZARD_MESSAGES.ar;
  const r = RESULT_MESSAGES.ar;

  await page.goto('/ar/assessment');
  await expectRtlAndFits(page);
  await expectAccessible(page);

  for (const [index, [questionId, value]] of ARABIC_RUN.entries()) {
    const prompt = QUESTIONS_AR[questionId].prompt;
    await expect(page.getByRole('heading', { name: prompt })).toBeVisible();
    if (questionId === 'occupationField') {
      // Arabic search finds the field by its Arabic name.
      await page.getByRole('combobox', { name: prompt }).fill('كهرب');
      await page.getByRole('option', { name: new RegExp(`^${OCCUPATION_FIELDS_AR.electrician}`) }).click();
    } else {
      const label = QUESTIONS_AR[questionId].options![value].label;
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      await page.getByRole('button', { name: new RegExp(`^${escaped}`) }).first().click();
    }
    const last = index === ARABIC_RUN.length - 1;
    await page.getByRole('button', { name: last ? w.seeResult : w.next, exact: true }).click();
  }

  await expect(page).toHaveURL(/\/ar\/assessment\/result$/);
  // These answers give the "not clear yet" verdict, as in English.
  await expect(page.getByRole('heading', { level: 1, name: r.verdict.unclearHeading })).toBeVisible();
  await expect(page.getByText(SIGNUP_PROMPT_MESSAGES.ar.title)).toBeVisible();
  // Guides keep their order and get their Arabic titles, marked "(English)" until stage C.
  await expect(page.getByTestId('result-guides').getByRole('listitem')).toHaveText([
    `${ARABIC_LINK_TEXT['/guides/ausbildung-from-egypt'].title}(بالإنجليزية)`,
    `${ARABIC_LINK_TEXT['/guides/german-level'].title}(بالإنجليزية)`,
    `${ARABIC_LINK_TEXT['/guides/fake-job-offers'].title}(بالإنجليزية)`,
  ]);
  await expectRtlAndFits(page);
  await expectAccessible(page);

  // "Save & email me": the emailed copy stays English, the link leads back here.
  await page.getByPlaceholder('you@example.com').fill(email);
  const [saveRequest] = await Promise.all([
    page.waitForRequest((req) => req.url().includes('/api/leads') && req.method() === 'POST'),
    page.getByRole('button', { name: SIGNUP_PROMPT_MESSAGES.ar.save }).click(),
  ]);
  const saved = saveRequest.postDataJSON();
  expect(saved.verdictHeading).toBe(RESULT_MESSAGES.en.verdict.unclearHeading);
  expect(saved.continueUrl).toMatch(/\/ar\/assessment\/result$/);
  expect(saved.eligibilityChecks[0].label).toBe('Education pathway');
  await expect(page.getByRole('button', { name: SIGNUP_PROMPT_MESSAGES.ar.saved })).toBeVisible();

  await page.getByRole('button', { name: SIGNIN_MESSAGES.ar.sendLink }).click();
  const codeBox = page.getByLabel(SIGNIN_MESSAGES.ar.code.label);
  await expect(codeBox).toBeVisible();
  await codeBox.fill(await latestSignInCode(email));
  await page.getByRole('button', { name: SIGNIN_MESSAGES.ar.code.submit, exact: true }).click();

  // Signed-in pages are English until stage D; the profile reached the account.
  await expect(page).toHaveURL(/\/matches/);
  await data.trackSignedIn(page);
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible();
});

test('the Arabic sign-in and plan pages are right-to-left, fit the screen and pass axe', async ({ page }) => {
  const pages: [string, string][] = [
    ['/ar/signin', SIGNIN_MESSAGES.ar.title],
    ['/ar/plans/tier-1', TIER1_PAGE.ar.title],
    ['/ar/plans/tier-2', TIER2_PAGE.ar.title],
    ['/ar/plans/tier-3', TIER3_PAGE.ar.title],
  ];
  for (const [path, title] of pages) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expectRtlAndFits(page);
    await expectAccessible(page);
  }
});

test('with Arabic remembered, the English assessment and plan pages lead to the Arabic ones', async ({ page, context }) => {
  await context.addCookies([{ name: 'novira_lang', value: 'ar', url: test.info().project.use.baseURL! }]);
  await page.goto('/assessment');
  await expect(page).toHaveURL(/\/ar\/assessment$/);
  await page.goto('/plans/tier-2');
  await expect(page).toHaveURL(/\/ar\/plans\/tier-2$/);
  await page.goto('/signin');
  await expect(page).toHaveURL(/\/ar\/signin$/);
  // Pages without an Arabic version stay English.
  await page.goto('/funding');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
