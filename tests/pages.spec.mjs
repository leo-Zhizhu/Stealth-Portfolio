import { expect, test } from '@playwright/test';

const pages = {
  '/': '#hero-name',
  '/dashboard': '#message',
  '/about': '.about-links',
  '/education': '.education-list',
  '/competitions': '.competition-caption h2',
  '/music': '.music-dock',
  '/music?track=5': '.music-index',
  '/projects': '#projects',
  '/projects/bev-perception': '.bev-stage',
  '/projects/langalpha': '.la-window',
  '/projects/sunlightcity': '.sun-heatmap',
  '/projects/explaining-markets': '.project-hero',
  '/missing-page': '.nf-digits',
};

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`direct links render at ${width}px`, async ({ page }) => {
    test.setTimeout(150000);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: width < 500 ? 'dark' : 'light' });
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/missing-page')) {
        failures.push(response.status() + ' ' + response.url());
      }
    });
    for (const [route, selector] of Object.entries(pages)) {
      await test.step(route, async () => {
        const response = await page.goto(route);
        expect(response.status()).toBe(route === '/missing-page' ? 404 : 200);
        await expect(page.locator(selector).first()).toBeVisible({ timeout: 15000 });
        const isDashboard = new URL(page.url()).pathname === '/dashboard';
        await expect(page.locator('.layout-back')).toHaveCount(isDashboard ? 0 : 1);
        const main = page.getByRole('main');
        expect(await main.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src))).toEqual([]);
        expect(failures).toEqual([]);
      });
    }
  });
}

test('an outdated entry script is recovered once without losing the requested URL', async ({ page }) => {
  let requests = 0;
  await page.route('**/assets/index-*.js', route => {
    if (++requests === 1) return route.fulfill({ status: 404, body: '' });
    return route.continue();
  });
  await page.goto('/education', { waitUntil: 'commit' });
  await expect(page.locator('.education-list')).toBeVisible({ timeout: 15000 });
  await expect(page).toHaveURL(/\/education$/);
  expect(requests).toBe(2);
});
