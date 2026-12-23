import { cardWithButton, expect, expectAccessible, signIn, test } from './support/fixtures';
import {
  asUser,
  endTrial,
  latestDeletionLink,
  latestSignInCode,
  myDocuments,
  newEmail,
  registerPaidSession,
  requestSignInLink,
  reviewDocument,
  sendCheckoutWebhook,
} from './support/api';
import { QUESTIONS_AR, WIZARD_MESSAGES } from '../src/lib/i18n/messages/assessment';
import { OCCUPATION_FIELDS_AR } from '../src/lib/i18n/messages/occupation-fields';
import { RESULT_MESSAGES } from '../src/lib/i18n/messages/result';
import { SIGNIN_MESSAGES, SIGNUP_PROMPT_MESSAGES } from '../src/lib/i18n/messages/signin';
import { ARABIC_LINK_TEXT, NAV_MESSAGES } from '../src/lib/i18n/messages/chrome';
import { TIER1_PAGE, TIER2_PAGE, TIER3_PAGE } from '../src/lib/i18n/messages/plan-pages';
import { GUIDES_INDEX_MESSAGES } from '../src/lib/i18n/messages/guides';
import { ARABIC_PATHS } from '../src/lib/i18n';
import { MATCH_BANNER_MESSAGES, MATCH_STATUS_MESSAGES, MATCHES_MESSAGES } from '../src/lib/i18n/messages/matches';
import {
  ACCOUNT_MESSAGES,
  CV_DOWNLOAD_MESSAGES,
  DOCUMENTS_MESSAGES,
  MESSAGES_PANEL_MESSAGES,
  PROFILE_MESSAGES,
  SUMMARY_REASONS_AR,
  AUTH_VERIFY_MESSAGES,
  DELETE_ACCOUNT_MESSAGES,
} from '../src/lib/i18n/messages/account';
import { INTERVIEW_PRACTICE_MESSAGES, INTERVIEW_QUESTIONS_AR } from '../src/lib/i18n/messages/interview-practice';
import {
  FAMILY_SHARE_MESSAGES,
  FAMILY_VIEW_MESSAGES,
  MY_PLAN_MESSAGES,
  PLAN_SHARED_MESSAGES,
  PLAN_STEPS_AR,
} from '../src/lib/i18n/messages/my-plan';
import { STUDENT_FUNDS_PER_MONTH_EUR, VISA_FEE_EUR, type PlanInput } from '../src/lib/my-plan';

// Arabic pages (MVP plan §1.7): right-to-left layout, the language switch
// and the remembered choice. Grows with each stage (stage A: the home page).

test('the Arabic home page is right-to-left, fits the screen and passes axe', async ({ page }) => {
  const response = await page.goto('/ar');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { level: 1, name: /اعرف طريقك إلى ألمانيا/ })).toBeVisible();
  // Not indexed until the founder has checked the Arabic (ARABIC_INDEXABLE).
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expectAccessible(page);
});

// The language menu (UI/UX peers study, 2026-12-23): a globe button with the
// current language opens the languages this page exists in.
async function switchLanguage(page: import('@playwright/test').Page, name: 'English' | 'العربية') {
  await page.getByTestId('language-switch').filter({ visible: true }).first().click();
  await page.getByTestId('language-menu').filter({ visible: true }).getByRole('link', { name }).click();
}

test('the language menu lists each language in its own name, marks the current one, and is remembered', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const button = page.getByTestId('language-switch').filter({ visible: true });
  await expect(button).toHaveAccessibleName('Language: English');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const menu = page.getByTestId('language-menu').filter({ visible: true });
  await expect(menu.locator('[aria-current="true"]')).toHaveText('English');
  const arabicLink = menu.getByRole('link', { name: 'العربية' });
  await expect(arabicLink).toHaveAttribute('hreflang', 'ar');
  await expect(arabicLink).toHaveAttribute('lang', 'ar');
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();
  await switchLanguage(page, 'العربية');
  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.getByTestId('language-switch').filter({ visible: true })).toHaveAccessibleName('اللغة: العربية');

  // Arabic is remembered: the English home page now leads to the Arabic one,
  // pages without an Arabic version stay English.
  await page.goto('/');
  await expect(page).toHaveURL(/\/ar$/);
  await page.goto('/about');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('language-switch')).toHaveCount(0);

  await page.goto('/ar');
  await switchLanguage(page, 'English');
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
  // Guides keep their order and lead to the Arabic guides (stage C).
  await expect(page.getByTestId('result-guides').getByRole('listitem')).toHaveText([
    ARABIC_LINK_TEXT['/guides/ausbildung-from-egypt'].title,
    ARABIC_LINK_TEXT['/guides/german-level'].title,
    ARABIC_LINK_TEXT['/guides/fake-job-offers'].title,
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

  // Stage D1: signing in from an Arabic page lands on the Arabic matches.
  await expect(page).toHaveURL(/\/ar\/matches/);
  await data.trackSignedIn(page);
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: /^الفرص المناسبة لك: \d+/ })).toBeVisible();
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

// Stage C: the Arabic guides, /ar/guides and the Arabic field pages. Each is
// compared with its English page: the same sections, the same figures, and
// no link to the English version of a page that has an Arabic one.
const GUIDE_PAGES = [
  '/guides/ausbildung-from-egypt',
  '/guides/german-level',
  '/guides/study-from-egypt',
  '/guides/recognition',
  '/guides/fake-job-offers',
  '/fields/nursing',
  '/guides',
];

async function articleFacts(page: import('@playwright/test').Page) {
  return page.locator('article').evaluate((article) => {
    const text = (article as HTMLElement).innerText;
    const figures = [...new Set((text.match(/\d[\d,.]*\d|\d/g) ?? []).map((n) => n.replace(/[.,]$/, '')))].sort();
    const ids = [...article.querySelectorAll('[id]')].map((e) => e.id).filter((id) => !id.startsWith('h-'));
    const links = [...article.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')!);
    return { figures, ids, links };
  });
}

test('the Arabic guides and field page match the English ones: sections, figures, links', async ({ page }) => {
  for (const path of GUIDE_PAGES) {
    await page.goto(path);
    const english = await articleFacts(page);
    const response = await page.goto(`/ar${path}`);
    expect(response?.status(), path).toBe(200);
    const arabic = await articleFacts(page);
    expect(arabic.ids, path).toEqual(english.ids);
    expect(arabic.figures, path).toEqual(english.figures);
    const toEnglish = arabic.links.filter((href) => ARABIC_PATHS.includes(href.split('#')[0]) && href !== '/');
    expect(toEnglish, path).toEqual([]);
  }
});

test('the Arabic guides are right-to-left, fit the screen, pass axe and stay out of Google for now', async ({ page }) => {
  for (const path of GUIDE_PAGES) {
    await page.goto(`/ar${path}`);
    const title = ARABIC_LINK_TEXT[path]?.title ?? GUIDES_INDEX_MESSAGES.ar.title;
    await expect(page.getByRole('heading', { level: 1, name: title }), path).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/ar${path}$`));
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expectRtlAndFits(page);
    await expectAccessible(page);
  }
});

test('with Arabic remembered, the English guides and field page lead to the Arabic ones', async ({ page, context }) => {
  await context.addCookies([{ name: 'novira_lang', value: 'ar', url: test.info().project.use.baseURL! }]);
  await page.goto('/guides/recognition');
  await expect(page).toHaveURL(/\/ar\/guides\/recognition$/);
  await page.goto('/fields/nursing');
  await expect(page).toHaveURL(/\/ar\/fields\/nursing$/);
});

// Stage D1: the signed-in matches page in Arabic.

const mm = MATCHES_MESSAGES.ar;
const ms = MATCH_STATUS_MESSAGES.ar;

// English sentences that must not show on the Arabic page (backend reasons,
// fit labels and page text that get Arabic at display time).
const ENGLISH_LEFTOVERS = [
  'Matches your chosen occupation field',
  'Strong fit',
  'Possible fit',
  'Your matches',
  'Unlock to see this match',
  'Mark as applied',
  'Not interested',
  'View official page',
];

async function expectNoEnglishLeftovers(page: import('@playwright/test').Page) {
  const text = await page.locator('main').innerText();
  for (const english of ENGLISH_LEFTOVERS) expect(text, english).not.toContain(english);
}

test('Arabic matches, Free after the trial: Arabic cards, locked matches and upgrades', async ({ page, data }) => {
  for (let i = 0; i < 3; i++) await data.listing();
  const user = await data.user();
  await endTrial(user);
  await signIn(page, user);

  await page.goto('/ar/matches');
  await expect(page.getByRole('heading', { level: 1, name: /^الفرص المناسبة لك: \d+/ })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByRole('heading', { name: /\[test\] Ausbildung/ })).toHaveCount(1);
  // Not an exact count: this test shares the welding field with parallel tests.
  await expect(page.getByTestId('locked-line')).toContainText('هنا مقفلة');
  await expect(page.getByRole('link', { name: new RegExp(`^${mm.path.Ausbildung} \\(\\d+\\)$`) })).toBeVisible();
  await expect(page.getByText('يطابق مجال المهنة الذي اخترته').first()).toBeVisible();
  await expect(page.getByText(MATCH_BANNER_MESSAGES.ar.upgradeTitle)).toBeVisible();
  // Links on the page stay in Arabic where an Arabic page exists.
  await expect(page.locator('a[href="/plans/tier-1"]')).toHaveCount(0);
  await expectNoEnglishLeftovers(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);

  // List | Map switch in Arabic: the Map view stays on the Arabic page.
  const viewSwitch = page.getByRole('navigation', { name: mm.viewLabel });
  await expect(viewSwitch.getByRole('link', { name: mm.viewList })).toHaveAttribute('aria-current', 'page');
  await viewSwitch.getByRole('link', { name: mm.viewMap }).click();
  await expect(page).toHaveURL(/\/ar\/matches\?.*view=map/);
  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.getByRole('heading', { name: MATCH_BANNER_MESSAGES.ar.mapTitle })).toBeVisible();
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('Arabic matches, Silver: save, hide with a reason, apply, CV request and progress', async ({ page, data }) => {
  const listing = await data.listing();
  const other = await data.listing();
  const user = await data.paidUser('Tier2');
  await signIn(page, user);

  await page.goto('/ar/matches');
  const card = (title: string, button: string) => cardWithButton(page, title, button);

  // Save, then undo.
  await card(listing.title, ms.saveStar).getByRole('button', { name: ms.saveStar }).click();
  await expect(card(listing.title, ms.undo).getByText(ms.saved)).toBeVisible();
  await card(listing.title, ms.undo).getByRole('button', { name: ms.undo }).click();

  // Not interested, with an Arabic reason.
  // "Not interested" sits in the card's ⋯ menu (UI/UX peers study, 2026-12-23).
  await card(other.title, ms.markApplied).getByRole('button', { name: ms.moreActions }).click();
  await page.getByRole('menuitem', { name: ms.notInterested }).click();
  await expect(page.getByText(ms.whyNot)).toBeVisible();
  await page.getByRole('button', { name: ms.notInterestedReasons.WrongField }).click();
  await expect(page.getByText(ms.hiddenNotInterested)).toBeVisible();
  await expect(page.getByText(`(${ms.notInterestedReasons.WrongField})`)).toBeVisible();

  // Mark as applied: status, Arabic date and the progress card.
  await card(listing.title, ms.markApplied).getByRole('button', { name: ms.markApplied }).click();
  // The card's status line (the filter has an option with the same words).
  await expect(cardWithButton(page, listing.title, ms.undo).locator('p', { hasText: ms.status.Applied })).toBeVisible();
  await expect(page.getByText(/^قدّمت في \d{1,2} [\u0600-\u06FF]+ \d{4}$/)).toBeVisible();
  await expect(page.getByRole('heading', { name: ms.progress })).toBeVisible();

  // Silver's CV request, in Arabic.
  await card(listing.title, mm.cvRequest).getByRole('button', { name: mm.cvRequest }).click();
  await expect(page.getByText(mm.cvStatus.Requested)).toBeVisible();

  // The filter select reads Arabic.
  await expect(page.getByRole('combobox').locator('option').first()).toHaveText(new RegExp(`^${mm.filters.Open}`));

  await expectNoEnglishLeftovers(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('with Arabic remembered, /matches opens the Arabic page and keeps the tab', async ({ page, data, context }) => {
  await data.listing();
  const user = await data.user();
  await signIn(page, user);
  await context.addCookies([{ name: 'novira_lang', value: 'ar', url: test.info().project.use.baseURL! }]);

  await page.goto('/matches?section=University');
  await expect(page).toHaveURL(/\/ar\/matches\?section=University$/);
  await expect(page.getByRole('heading', { level: 1, name: /^الفرص المناسبة لك/ })).toBeVisible();
});

// Stage D2: the account area in Arabic.

const am = ACCOUNT_MESSAGES.ar;
const dm = DOCUMENTS_MESSAGES.ar;
const pm = PROFILE_MESSAGES.ar;
const mp = MESSAGES_PANEL_MESSAGES.ar;

// Page text of the English account area that must not show on the Arabic one.
const ACCOUNT_ENGLISH_LEFTOVERS = [
  'Your account',
  'Matching profile',
  'CV details',
  'Your CV',
  'Your documents',
  'Upload document',
  'Under review',
  'Needs another look',
  'Payments',
  'Your plan',
  'Upgrade →',
  'Loading',
  'Live chat with our team',
  'Upload at least two approved documents',
];

// The team's messages are written in English for now (the panel says so),
// so the list of messages itself is left out.
async function expectNoAccountEnglish(page: import('@playwright/test').Page) {
  const text = await page
    .locator('main')
    .evaluate((main) => {
      const copy = main.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[data-testid="message-list"]').forEach((list) => list.remove());
      return copy.innerText ?? copy.textContent ?? '';
    });
  for (const english of ACCOUNT_ENGLISH_LEFTOVERS) expect(text, english).not.toContain(english);
}

test('Arabic account, profile tab: Arabic questions, CV details note, summary reason and save bar', async ({ page, data }) => {
  const user = await data.paidUser('Tier2');
  await signIn(page, user);

  await page.goto('/ar/account');
  await expect(page.getByRole('heading', { level: 1, name: am.title })).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(`^${am.title}`));
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  const tabs = page.getByRole('navigation', { name: am.tabsLabel });
  for (const tab of [am.tabs.profile, am.tabs.documents, am.tabs.messages]) {
    await expect(tabs.getByRole('link', { name: tab })).toBeVisible();
  }
  await expect(tabs.getByRole('link', { name: am.tabs.documents })).toHaveAttribute('href', '/ar/account/documents');
  await expect(page.getByRole('heading', { name: pm.matchingProfile })).toBeVisible();
  await expect(page.getByText(QUESTIONS_AR.germanLevel.label, { exact: true })).toBeVisible();

  // The CV details: the Arabic-only note, and the backend's reason in Arabic.
  await page.getByTestId('cv-details-toggle').click();
  await expect(page.getByText(pm.cvLanguageNote)).toBeVisible();
  await expect(
    page.getByText(
      SUMMARY_REASONS_AR[
        'Upload at least two approved documents (for example a passport and an education or language certificate) to generate an accurate summary.'
      ],
    ),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: CV_DOWNLOAD_MESSAGES.ar.title })).toBeVisible();
  await expectNoAccountEnglish(page);
  await expectRtlAndFits(page);
  // Before editing: the green "saved" state of the save bar has a contrast
  // problem of its own, on the English page too (tracked in languages.md).
  await expectAccessible(page);

  // Editing shows the Arabic save bar.
  await page.getByPlaceholder(pm.phonePlaceholder).fill('+20 100 000 0000');
  await expect(page.getByRole('button', { name: pm.saveChanges })).toBeVisible();
  await page.getByRole('button', { name: pm.saveChanges }).click();
  await expect(page.getByRole('button', { name: pm.savedOk })).toBeVisible();
});

test('Arabic account, documents tab: upload, review states and the corrected-version flow', async ({ page, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/ar/account/documents');
  await expect(page.getByRole('heading', { name: dm.title })).toBeVisible();
  await page.getByRole('textbox', { name: dm.nameLabel }).fill('جواز سفري');
  await page.getByLabel(dm.fileLabel).setInputFiles({
    name: 'passport.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n% e2e test document\n'),
  });
  await page.getByRole('button', { name: dm.upload }).click();
  await expect(page.getByText(dm.uploaded)).toBeVisible();
  await expect(page.getByText(dm.status.PendingReview, { exact: true })).toBeVisible();

  const [document] = await myDocuments(user);
  await reviewDocument(user.id, document.id, 'Denied');
  await page.reload();
  await expect(page.getByText(dm.status.Denied, { exact: true })).toBeVisible();
  await expect(page.getByLabel(am.docsNeedLook(1))).toBeVisible();
  await page.getByRole('button', { name: dm.uploadCorrected }).click();
  await expect(page.getByText(dm.correcting)).toBeVisible();

  await expectNoAccountEnglish(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('Arabic account, messages tab: Arabic panel, the team note and sending', async ({ page, data }) => {
  const user = await data.paidUser('Tier2');
  await signIn(page, user);

  await page.goto('/ar/account/messages');
  await expect(page.getByRole('heading', { name: mp.title })).toBeVisible();
  await expect(page.getByText(mp.liveChat)).toBeVisible();
  await expect(page.getByText(mp.englishNote)).toBeVisible();
  await page.getByPlaceholder(mp.placeholder).fill('مرحبًا، عندي سؤال');
  await page.getByRole('button', { name: mp.send }).click();
  await expect(page.getByText('مرحبًا، عندي سؤال')).toBeVisible();
  await expect(page.getByText(mp.you, { exact: true }).first()).toBeVisible();
  // The floating contact button stays hidden here, as on the English tab.
  await expect(page.getByRole('button', { name: NAV_MESSAGES.ar.contactUs })).toHaveCount(0);

  await expectNoAccountEnglish(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('Arabic account, plan tab: plan card, payments and upgrades in Arabic', async ({ page, data }) => {
  const user = await data.paidUser('Tier1');
  await signIn(page, user);

  await page.goto('/ar/account/plan');
  await expect(page.getByRole('heading', { name: am.yourPlan('برونزي') })).toBeVisible();
  await expect(page.getByText(am.planSummary.Tier1)).toBeVisible();
  await expect(page.getByText(/^الاشتراك ساري حتى \d{1,2} [\u0600-\u06FF]+ \d{4}/)).toBeVisible();
  await expect(page.getByRole('heading', { name: am.paymentsTitle })).toBeVisible();
  await expect(page.getByText(am.oneMonth('برونزي'))).toBeVisible();
  await expect(page.getByRole('link', { name: am.comparePlans })).toHaveAttribute('href', '/ar#services');

  await expectNoAccountEnglish(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('with Arabic remembered, the Stripe return and the invoice notice land on the Arabic account', async ({ page, data, context }) => {
  const user = await data.user();
  await signIn(page, user);
  await context.addCookies([{ name: 'novira_lang', value: 'ar', url: test.info().project.use.baseURL! }]);

  // Stripe sends the user back to the English address.
  const sessionId = await registerPaidSession(user, 'Tier1');
  await page.goto(`/account?checkout_session=${sessionId}&tier=Tier1`);
  await expect(page).toHaveURL(/\/ar\/account$/);
  await expect(page.getByText(/^تم تأكيد الدفع\. مرحبًا بك في باقة برونزي، وهي مفعّلة حتى/)).toBeVisible();
  expect((await sendCheckoutWebhook(sessionId)).status).toBe(200);

  await page.goto('/account/plan?invoice=unavailable');
  await expect(page).toHaveURL(/\/ar\/account\/plan$/);
  await expect(page.getByRole('alert').filter({ hasText: am.invoiceUnavailable })).toBeVisible();
});

// Stage D3a: the email link, editing the assessment, account deletion and
// interview practice.

const del = DELETE_ACCOUNT_MESSAGES.ar;
const ip = INTERVIEW_PRACTICE_MESSAGES.ar;

test('with Arabic remembered, the English email link signs in on the Arabic page and lands on the Arabic matches', async ({ page, data, context }) => {
  await data.listing();
  const user = await data.user();
  await context.addCookies([{ name: 'novira_lang', value: 'ar', url: test.info().project.use.baseURL! }]);

  const link = new URL(await requestSignInLink(user.email));
  await page.goto(link.pathname + link.search);
  await expect(page).toHaveURL(/\/ar\/matches$/);
  await expect(page.getByRole('heading', { level: 1, name: /^الفرص المناسبة لك/ })).toBeVisible();

  // A used link shows the Arabic error.
  await page.goto(link.pathname + link.search);
  await expect(page.getByRole('heading', { name: AUTH_VERIFY_MESSAGES.ar.invalidTitle })).toBeVisible();
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('editing the assessment in Arabic returns to the Arabic account', async ({ page, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/ar/assessment/edit');
  await expect(page.getByRole('heading', { name: QUESTIONS_AR.country.prompt })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('account deletion in Arabic: reasons, the email step, and the Arabic confirm page', async ({ page, data }) => {
  const user = await data.user();
  await signIn(page, user);

  // Reached from Account settings at the bottom of the Plan & settings tab.
  await page.goto('/ar/account/plan');
  await expect(page.getByRole('heading', { name: am.settingsTitle })).toBeVisible();
  await page.getByRole('link', { name: am.deleteLink, exact: true }).click();
  await expect(page).toHaveURL(/\/ar\/account\/delete$/);
  await expect(page.getByRole('heading', { name: del.title })).toBeVisible();
  await expectRtlAndFits(page);
  await expectAccessible(page);
  await page.getByRole('button', { name: del.reasons[3] }).click();
  await page.getByRole('button', { name: del.send }).click();
  await expect(page.getByText(del.sentBody)).toBeVisible();
  await expect(page.getByText(del.emailNote)).toBeVisible();

  // The email's link is the English address; Arabic is remembered (this
  // browser visited Arabic pages), so it opens in Arabic.
  const link = new URL(await latestDeletionLink(user.email));
  await page.goto(link.pathname + link.search);
  await expect(page).toHaveURL(/\/ar\/account\/confirm-delete\?token=/);
  await expect(page.getByRole('heading', { name: del.confirmTitle })).toBeVisible();
  await expectAccessible(page);

  // The language switch keeps the token.
  await switchLanguage(page, 'English');
  await expect(page).toHaveURL(/\/account\/confirm-delete\?token=/);
  await expect(page.getByRole('heading', { name: 'Confirm account deletion' })).toBeVisible();
  await page.goto(link.pathname.replace('/account', '/ar/account') + link.search);

  await page.getByLabel(del.emailLabel).fill(user.email);
  await page.getByRole('button', { name: del.confirm }).click();
  await expect(page.getByRole('heading', { name: del.scheduledTitle })).toBeVisible();
  await expect(page.getByText(/\d{1,2} [\u0600-\u06FF]+ \d{4}/)).toBeVisible();
  expect((await asUser(user, '/auth/me')).status).toBe(401);
});

test('interview practice in Arabic: Silver practises German answers, Free sees the Arabic locked view', async ({ page, data }) => {
  const silver = await data.paidUser('Tier2');
  await signIn(page, silver);

  await page.goto('/ar/interview-practice');
  await expect(page.getByRole('heading', { level: 1, name: ip.title })).toBeVisible();
  await expect(page.getByText(ip.feedbackLanguageNote)).toBeVisible();
  await expect(page.getByText(INTERVIEW_QUESTIONS_AR['why-company'].meaning)).toBeVisible();
  await expect(page.getByTestId('practice-notice')).toHaveText(ip.notice);
  await expect(page.getByTestId('practice-left')).toHaveText(ip.left(10, 10));
  await expectRtlAndFits(page);
  await expectAccessible(page);
  await page.getByTestId('practice-answer').fill(
    'Ich heiße Test. Ich komme aus Kairo und möchte eine Ausbildung als Schweißer machen, weil ich gern mit Metall arbeite.',
  );
  await page.getByTestId('practice-submit').click();
  await expect(page.getByTestId('practice-improved')).toBeVisible();
  await expect(page.getByRole('heading', { name: ip.improved })).toBeVisible();
  await expect(page.getByTestId('practice-left')).toHaveText(ip.left(9, 10));

  const free = await data.user();
  await page.context().clearCookies();
  await signIn(page, free);
  await page.goto('/ar/interview-practice');
  await expect(page.getByTestId('practice-locked')).toContainText(ip.lockedText);
  await expect(page.getByText(ip.exampleStrengths[0])).toBeVisible();
  await expect(page.locator('a[href="/plans/tier-2"]')).toHaveCount(0);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

// Stage D3b: /ar/my-plan and the family share.
const plan = MY_PLAN_MESSAGES.ar;
const planShared = PLAN_SHARED_MESSAGES.ar;
const fam = FAMILY_VIEW_MESSAGES.ar;
const stepText = (id: string, path: PlanInput['path']) =>
  PLAN_STEPS_AR[id]({ path, startMonth: '2027-10', germanLevel: null, schoolCertificateOnly: true, occupationField: null });

const PLAN_ENGLISH_LEFTOVERS = [
  'Official source',
  'What it costs',
  'Official fees',
  'Your total so far',
  'Start in',
  'As early as you can',
  'Visa fee',
  'Book a TLScontact appointment',
  'Money the embassy asks',
];

async function expectNoPlanEnglish(page: import('@playwright/test').Page) {
  const text = await page.locator('main').innerText();
  for (const english of PLAN_ENGLISH_LEFTOVERS) expect(text, english).not.toContain(english);
}

test('my plan in Arabic, signed out: Arabic steps, fees and totals, both paths', async ({ page }) => {
  await page.goto('/ar/my-plan');
  await expect(page.getByRole('heading', { level: 1, name: plan.title })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByTestId('plan-step-visa')).toContainText(stepText('visa', 'ausbildung').title);
  await expect(page.getByTestId('plan-step-visa')).toContainText(planShared.officialSource);
  await expect(page.getByTestId('plan-step-detail')).toHaveCount(0); // the checklist is Bronze
  await expect(page.getByTestId('plan-upgrade')).toContainText(plan.upgrade);
  await expect(page.getByText(`${VISA_FEE_EUR} يورو`).first()).toBeVisible();
  await expect(page.getByTestId('family-share-signin').locator('a')).toHaveAttribute('href', '/ar/signin');
  await expectNoPlanEnglish(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);

  await page.getByText(plan.pathUniversity, { exact: true }).click();
  await expect(page.getByTestId('plan-step-blocked-account')).toContainText(`${STUDENT_FUNDS_PER_MONTH_EUR} يورو`);
  await page.getByTestId('plan-cost-course').fill('200');
  await expect(page.getByTestId('plan-total')).toContainText(plan.total);
  await expect(page.getByTestId('plan-total')).toContainText('يورو');
  await expectNoPlanEnglish(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);
});

test('my plan in Arabic, signed in: Arabic checklist and calendar file, an Arabic family link with a switch to English', async ({ page, browser, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/ar/my-plan');
  await expect(page.getByTestId('plan-step-detail').first()).toBeVisible();
  await expect(page.getByTestId('plan-step-visa')).toContainText(stepText('visa', 'ausbildung').detail[0]);
  const download = page.waitForEvent('download');
  await page.getByTestId('plan-calendar').click();
  const ics = await (await download).createReadStream().then(async (stream) => {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks).toString('utf8');
  });
  expect(ics).toContain(`SUMMARY:ابدأ: ${stepText('visa', 'ausbildung').title}`);
  expect(ics).not.toMatch(/SUMMARY:(Start|Done by now)/);

  await page.getByTestId('family-share-create').click();
  const url = await page.getByTestId('family-share-url').inputValue();
  expect(url).toMatch(/\/ar\/family\/[^/]+$/);
  await expect(page.getByText(FAMILY_SHARE_MESSAGES.ar.linkLanguageNote)).toBeVisible();
  await expectNoPlanEnglish(page);
  await expectRtlAndFits(page);
  await expectAccessible(page);

  // A relative opens it, not signed in: the Arabic family page.
  const family = await browser.newContext();
  const familyPage = await family.newPage();
  await familyPage.goto(url);
  await expect(familyPage.getByRole('heading', { level: 1, name: fam.title })).toBeVisible();
  await expect(familyPage.getByTestId('family-steps')).toContainText(stepText('visa', 'ausbildung').title);
  await expect(familyPage.getByTestId('print-button')).toHaveText(fam.print);
  await expect(familyPage.getByText(user.email)).toHaveCount(0);
  await expect(familyPage.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(familyPage.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');
  await expectNoPlanEnglish(familyPage);
  await expectRtlAndFits(familyPage);
  await expectAccessible(familyPage);

  // The switch opens the same plan in English, same token.
  const token = url.split('/family/')[1];
  await switchLanguage(familyPage, 'English');
  await expect(familyPage).toHaveURL(new RegExp(`:\\d+/family/${token}$`));
  await expect(familyPage.locator('html')).toHaveAttribute('lang', 'en');
  await expect(familyPage.getByRole('heading', { level: 1, name: 'A plan to Germany' })).toBeVisible();
  await family.close();

  // With Arabic remembered, the English family address opens the Arabic page.
  const remembered = await browser.newContext();
  const rememberedPage = await remembered.newPage();
  const origin = new URL(url).origin;
  await rememberedPage.goto(`${origin}/ar`);
  await rememberedPage.goto(`${origin}/family/${token}`);
  await expect(rememberedPage).toHaveURL(new RegExp(`/ar/family/${token}$`));

  // Turned off: the Arabic page says so, in Arabic.
  await page.getByTestId('family-share-off').click();
  await expect(page.getByTestId('family-share-create')).toBeVisible();
  await rememberedPage.reload();
  await expect(rememberedPage.getByTestId('family-unavailable')).toContainText(fam.gone);
  await expect(rememberedPage.getByRole('heading', { level: 1, name: fam.unavailableTitle })).toBeVisible();
  await expectAccessible(rememberedPage);
  await remembered.close();
});
