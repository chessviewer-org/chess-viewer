import { PRERENDERED_ROUTES } from '@scripts/prerendered-routes.mjs';

import { expect, test } from './site';

for (const route of PRERENDERED_ROUTES) {
  test(`${route} opens, fits the screen and shows its images`, async ({
    page
  }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('main')).not.toBeEmpty();
    await page.waitForLoadState('networkidle');
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      brokenImages: [...document.images]
        .filter((image) => image.getClientRects().length > 0)
        .filter((image) => image.complete && image.naturalWidth === 0)
        .map((image) => image.src)
    }));
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.brokenImages).toEqual([]);
  });
}

test('an unknown address shows the not found page', async ({
  page,
  problems
}) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.locator('main')).toContainText('404');
  problems.splice(
    0,
    problems.length,
    ...problems.filter((text) => !/404/.test(text))
  );
});
