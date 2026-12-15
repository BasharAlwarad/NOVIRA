import { expect, expectAccessible, test } from './support/fixtures';

// Journey 10: the public pages load (no error page) and pass the
// accessibility scan.
const PAGES: { path: string; heading: RegExp }[] = [
  { path: '/', heading: /./ },
  { path: '/plans/tier-1', heading: /Every match, checked against your profile/ },
  { path: '/plans/tier-2', heading: /./ },
  { path: '/plans/tier-3', heading: /./ },
  { path: '/about', heading: /./ },
  { path: '/free-help', heading: /./ },
  { path: '/offer-check', heading: /./ },
  { path: '/funding', heading: /./ },
  { path: '/interview-guide', heading: /./ },
  { path: '/signin', heading: /./ },
  { path: '/guides/ausbildung-from-egypt', heading: /Ausbildung in Germany from Egypt/ },
  { path: '/guides/german-level', heading: /The German level you need/ },
  { path: '/guides/study-from-egypt', heading: /Studying in Germany from Egypt/ },
  { path: '/guides/recognition', heading: /Recognition of Egyptian qualifications/ },
  { path: '/guides/fake-job-offers', heading: /How to spot a fake Germany job offer/ },
  { path: '/fields/nursing', heading: /Nursing in Germany from Egypt/ },
  { path: '/guides', heading: /^Guides$/ },
];

for (const { path, heading } of PAGES) {
  test(`public page ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText(/something went wrong|page not found/i)).toHaveCount(0);
    await expectAccessible(page);
  });
}
