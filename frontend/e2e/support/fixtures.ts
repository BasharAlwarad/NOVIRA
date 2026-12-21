import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';
import * as api from './api';
import { FRONTEND_URL } from './env';

// Every test gets `data`: creates users and listings through the API and
// deletes all of it afterwards (backend /dev/test-data/cleanup, which only
// touches @example.com users and "[test]" listings).

export class TestData {
  private readonly userIds = new Set<string>();
  private readonly opportunityIds = new Set<string>();

  async user(profile?: api.Profile) {
    const user = await api.signUp(profile);
    this.userIds.add(user.id);
    return user;
  }

  /** Same as user(), then pays for the plan through the Stripe webhook. */
  async paidUser(tier: 'Tier1' | 'Tier2', profile?: api.Profile) {
    const user = await this.user(profile);
    await api.pay(user, tier);
    return user;
  }

  async listing(options?: api.ListingOptions) {
    const listing = await api.createListing(options);
    this.opportunityIds.add(listing.id);
    return listing;
  }

  trackUserId(id: string) {
    this.userIds.add(id);
  }

  trackListingId(id: string) {
    this.opportunityIds.add(id);
  }

  /** Tracks whoever is signed in in this browser (a user made through the UI). */
  async trackSignedIn(page: Page) {
    const cookie = (await page.context().cookies(FRONTEND_URL)).find((c) => c.name === 'novira_session');
    if (!cookie) throw new Error('Not signed in');
    this.userIds.add(await api.userIdForSession(cookie.value));
  }

  async cleanup() {
    await api.cleanup([...this.userIds], [...this.opportunityIds]);
  }
}

export const test = base.extend<{ data: TestData }>({
  // Each test is its own visitor: the frontend limits sign-in requests per
  // client address (X-Forwarded-For, set by the real proxy in production),
  // and every test runs from this one machine.
  extraHTTPHeaders: async ({}, provide) => {
    const octet = () => Math.floor(Math.random() * 254) + 1;
    await provide({ 'X-Forwarded-For': `10.${octet()}.${octet()}.${octet()}` });
  },
  // §2.4 T3: anything the Content-Security-Policy blocks fails the test, so a
  // new script, image host or connection the policy doesn't allow is caught
  // here rather than by a visitor (Chromium reports each block as a console
  // error: "Refused to … because it violates the following Content Security
  // Policy directive").
  page: async ({ page }, provide) => {
    const violations: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
        violations.push(`${page.url()}: ${message.text()}`);
      }
    });
    await provide(page);
    expect(violations, 'Content-Security-Policy blocked something').toEqual([]);
  },
  // `provide` is Playwright's fixture callback (usually called `use`, which
  // ESLint's React-hooks rule mistakes for React's use()).
  data: async ({}, provide) => {
    const data = new TestData();
    await provide(data);
    await data.cleanup();
  },
});

export { expect };

/** Signs this browser in as the user (the cookie /api/auth/verify would set). */
export async function signIn(page: Page, user: api.TestUser) {
  await page.context().addCookies([
    { name: 'novira_session', value: user.token, url: FRONTEND_URL, httpOnly: true, sameSite: 'Lax' },
  ]);
}

/**
 * Accessibility scan (item 6): fails on any "serious" or "critical" axe
 * finding for WCAG 2.1 A/AA on the page as it is now.
 */
export async function expectAccessible(page: Page) {
  // Let fade-ins finish first: half-transparent text mid-transition reads as
  // a contrast failure. Never-ending animations (spinners) don't block it.
  // Two frames first: a fade-in that starts on the next frame
  // (QuestionTransition) isn't "running" yet, so the wait below would pass
  // while the text is still invisible (flaky contrast failures, 2026-12-21).
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 3_000 })
    .catch(() => {});
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const summary = blocking.map(
    (v) => `${v.impact}: ${v.id} (${v.help}) at ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`,
  );
  // Soft: the journey goes on, so one run lists every page's problems; the test still fails.
  expect.soft(summary, `Accessibility problems on ${page.url()}`).toEqual([]);
}

/** The nearest box around a listing's heading that also holds the named button. */
export function cardWithButton(page: Page, title: string, button: string) {
  return page
    .getByRole('heading', { name: title })
    .locator(`xpath=ancestor::*[.//button[normalize-space()="${button}"]][1]`);
}
