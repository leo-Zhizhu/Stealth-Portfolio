import { expect, test } from '@playwright/test';

// Sample alpha on the persistent trail layer so antialiasing differences are harmless.
function coverage(page) {
  return page.locator('.nf-digits[data-ready] canvas').first().evaluate(canvas => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let pixels = 0;
    for (let i = 3; i < data.length; i += 64) if (data[i]) pixels++;
    return pixels;
  });
}

test('broken links keep their URL, grow a 404 and let visitors replay or return home', async ({ page }) => {
  const time = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(+time + 1000));
  const response = await page.goto('/lost/nested?from=archive');
  expect(response.status()).toBe(404);
  await expect(page).toHaveURL(/\/lost\/nested\?from=archive$/);
  await expect(page.getByRole('heading', { name: '404 Page not found' })).toBeVisible();
  await page.clock.fastForward(32);
  const seeds = await coverage(page);
  await page.clock.fastForward(1800);
  const partial = await coverage(page);
  await page.clock.fastForward(3500);
  expect(seeds).toBeGreaterThan(0);
  expect(partial).toBeGreaterThan(seeds);
  expect(await coverage(page)).toBeGreaterThan(partial);
  await page.getByRole('button', { name: 'Replay' }).click();
  await page.clock.fastForward(32);
  expect(await coverage(page)).toBeLessThan(partial);
  await page.getByRole('link', { name: 'Return home' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page).not.toHaveTitle(/404/);
});

test('unknown projects show the still design with reduced motion on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const response = await page.goto('/projects/unknown');
  expect(response.status()).toBe(404);
  await expect(page.locator('.nf-digits[data-ready]')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Return home' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Replay' })).toBeHidden();
  const still = await coverage(page);
  expect(still).toBeGreaterThan(0);
  expect(await coverage(page)).toBe(still);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('deep links, static assets and APIs keep their original response types', async ({ request }) => {
  for (const url of ['/dashboard', '/projects', '/projects/sunlightcity', '/projects/LangAlpha/']) {
    const response = await request.get(url);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');
  }
  const icon = await request.get('/favicon.png');
  expect(icon.headers()['content-type']).toContain('image/png');
  const missing = await request.get('/api/missing', { headers: { Accept: 'text/html' } });
  expect(missing.status()).toBe(404);
  expect(missing.headers()['content-type']).toContain('application/json');
});
