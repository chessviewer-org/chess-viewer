import type { Page } from '@playwright/test';

import { expect, fenInput, pageSettled, test, visibleControl } from './site';

const ROUTES = ['/', '/fairy-chess', '/latex', '/docs', '/export', '/settings'];

for (const route of ROUTES)
  test(`${route} is drawn and started without a stylesheet file`, async ({
    page
  }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(request.url()));
    await page.addInitScript(() => {
      type Part = { y: number; height: number; style: string };
      const looks: Part[][] = [];
      Object.assign(globalThis, { looks });
      const same = (before: Part[] | undefined, after: Part[]) =>
        before?.length === after.length &&
        before.every((part, index) => {
          const now = after[index];
          return (
            now?.style === part.style &&
            Math.abs(part.y - now.y) <= 1 &&
            Math.abs(part.height - now.height) <= 1
          );
        });
      const look = () => {
        const parts = document.querySelectorAll('nav a, nav button, main h1');
        const state = [...parts].map((part) => {
          const { y, height } = part.getBoundingClientRect();
          const { color, fontSize } = getComputedStyle(part);
          return { y, height, style: `${color} ${fontSize}` };
        });
        const parsed = document.readyState !== 'loading';
        if (parsed && !same(looks.at(-1), state)) looks.push(state);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goto(route);
    await expect(page.locator('html')).toHaveClass(/app-ready/);
    const shared = await page
      .locator('link[rel="stylesheet"][disabled]')
      .evaluateAll((links) =>
        links.map((link) => (link as HTMLLinkElement).href)
      );
    expect(shared.length).toBeGreaterThan(0);
    expect(requested.filter((url) => shared.includes(url))).toEqual([]);
    await pageSettled(page);
    const looks = await page.evaluate(
      () => (globalThis as unknown as { looks: unknown[] }).looks
    );
    expect(looks).toHaveLength(1);
  });

test('a repeat visit does not ask for the styles again', async ({ page }) => {
  await page.goto('/docs');
  await pageSettled(page);
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/app-ready/);
  expect(requested.length).toBeGreaterThan(0);
  expect(requested.filter((url) => url.endsWith('.css'))).toEqual([]);
});

async function pressBeforeReady(page: Page, name: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const entry = /\/static\/js\/index-[\w-]+\.js$/;
  await page.route(entry, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const corner = page.locator('[data-row][data-col]').first();
  await expect(corner).toHaveAttribute('data-row', '0');
  await visibleControl(page, name).click();
  await expect(page.locator('html')).not.toHaveClass(/app-ready/);
  const visitor = await page.locator('html').getAttribute('class');
  release();
  await expect(page.locator('html')).toHaveClass(/app-ready/);
  await expect(corner).toHaveAttribute('data-row', '7');
  return visitor ?? '';
}

test('a button pressed before the page is ready is pressed once', async ({
  page
}) => {
  expect(await pressBeforeReady(page, 'Flip')).not.toContain('prerender-dirty');
});

test('a returning visitor keeps an early press as well', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('chess-fen', '"8/8/8/8/8/8/8/K6k w - - 0 1"')
  );
  expect(await pressBeforeReady(page, 'Flip')).toContain('prerender-dirty');
  await expect(fenInput(page)).toHaveValue(/^8\/8\/8\/8\/8\/8\/8\/K6k/);
});
