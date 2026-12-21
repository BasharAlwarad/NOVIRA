import { defineConfig } from '@playwright/test';
import { BACKEND_URL, E2E_ADMIN_KEY, E2E_PROXY_SECRET, E2E_WEBHOOK_SECRET, FRONTEND_URL } from './e2e/support/env';

// Browser tests (testing track Stage 3, MVP plan §1.5 items 5 + 6).
// Playwright starts both apps itself, never the founder's :3000/:5080:
// - the backend on :5081, on the LOCAL test database (NOVIRA_TEST_DB=1) with
//   every outside service replaced by a stand-in (no email, Azure, Stripe or
//   paid AI call — backend/Services/Fakes/);
// - a production build of the frontend on :3001, built into .next-e2e so it
//   never touches the founder's .next.
// Locally an already running pair on those ports is reused; it must have
// been started with the same settings (see docs/engineering/Testing.md §6).
const stripeLink = (name: string) => `https://buy.stripe.com/test_e2e_${name}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: process.env.CI ? 2 : 2,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'phone', use: { browserName: 'chromium', viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      command: 'dotnet run -c Release --no-launch-profile --project ../backend --urls http://localhost:5081',
      url: `${BACKEND_URL}/auth/me`, // 401 = up
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        ...(process.env as Record<string, string>),
        ASPNETCORE_ENVIRONMENT: 'Development',
        NOVIRA_TEST_DB: '1',
        Testing__FakeExternalServices: 'true',
        Testing__BackendBaseUrl: BACKEND_URL,
        Admin__Key: E2E_ADMIN_KEY,
        Stripe__WebhookSecret: E2E_WEBHOOK_SECRET,
        Frontend__BaseUrl: FRONTEND_URL,
        Proxy__SharedSecret: E2E_PROXY_SECRET,
        // All test traffic comes from this one machine (Program.cs).
        RateLimits__AuthPerMinute: '1000',
      },
    },
    {
      command: 'npm run build && npm run start -- -p 3001',
      url: FRONTEND_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 420_000,
      env: {
        ...(process.env as Record<string, string>),
        NOVIRA_VERIFY_DIST_DIR: '.next-e2e',
        API_BASE_URL: BACKEND_URL,
        NEXT_PUBLIC_BACKEND_URL: BACKEND_URL,
        NEXT_PUBLIC_SITE_URL: FRONTEND_URL,
        PROXY_SHARED_SECRET: E2E_PROXY_SECRET,
        // Fixed stand-in links: the checkout button's target is checked,
        // Stripe's own hosted page is never opened.
        NEXT_PUBLIC_TIER1_PAYMENT_LINK: stripeLink('tier1'),
        NEXT_PUBLIC_TIER2_PAYMENT_LINK: stripeLink('tier2'),
        NEXT_PUBLIC_TIER2_PAYMENT_LINK_FROM_TIER1: stripeLink('tier2_from_tier1'),
        NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_FREE: stripeLink('tier3_from_free'),
        NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_TIER1: stripeLink('tier3_from_tier1'),
        NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_TIER2: stripeLink('tier3_from_tier2'),
        NEXT_PUBLIC_TIER3_SUCCESS_FEE_PAYMENT_LINK: stripeLink('tier3_success_fee'),
        NEXT_PUBLIC_SENTRY_DSN: '',
        NEXT_PUBLIC_PLAUSIBLE_DOMAIN: '',
      },
    },
  ],
});
