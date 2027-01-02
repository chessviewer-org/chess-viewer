import type { Page } from '@playwright/test';

import { appReady, expect, openReady, pageSettled, test } from './site';

interface Frames {
  states: string[];
  shift: number;
}

async function reloadAndWatch(page: Page, selector: string) {
  await page.addInitScript((watched) => {
    const frames: Frames = { states: [], shift: 0 };
    Object.assign(globalThis, { frames });
    if (PerformanceObserver.supportedEntryTypes.includes('layout-shift'))
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          frames.shift += (entry as PerformanceEntry & { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
    const look = () => {
      const shown = [...document.querySelectorAll(watched)].find(
        (element) => element.getClientRects().length > 0
      );
      if (document.body && document.fonts.status === 'loaded') {
        const box = shown?.getBoundingClientRect();
        const state = box
          ? [box.x + scrollX, box.y + scrollY, box.width, box.height]
              .map(Math.round)
              .join(' ')
          : 'missing';
        if (frames.states.at(-1) !== state) frames.states.push(state);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, selector);
  await page.reload({ waitUntil: 'networkidle' });
  await appReady(page);
  return page.evaluate(
    () => (globalThis as unknown as { frames: Frames }).frames
  );
}

const SAVED = 700;
const SLOW_FILE = 400;

test('the open problem form stays in place during a reload', async ({
  page
}) => {
  await page.goto('/fairy-chess');
  await page.getByRole('tab', { name: 'Problem' }).click();
  await expect(page.getByText('Total invisible pieces')).toBeVisible();
  await page.waitForTimeout(SAVED);
  await page.route(/\/FairyProblem-[\w-]+\.(?:js|css)$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_FILE));
    await route.continue();
  });
  const { states, shift } = await reloadAndWatch(
    page,
    '[id$="-problem-panel"]'
  );
  expect(states).toHaveLength(1);
  expect(states).not.toContain('missing');
  expect(shift).toBe(0);
});

test('the chosen palette page and named pieces stay after a reload', async ({
  page
}) => {
  await openReady(page, '/fairy-chess');
  const symbols = page.getByRole('toolbar', { name: 'White and black pieces' });
  await symbols.press('ArrowRight');
  const second = '[aria-label="Neutral pieces and markers"]';
  await expect(page.locator(second)).toBeVisible();
  const palette = await reloadAndWatch(page, second);
  expect(palette.states).toHaveLength(1);
  expect(palette.states).not.toContain('missing');

  await page.getByRole('tab', { name: 'Named' }).click();
  const named = '[aria-label="Named fairy pieces"]';
  await expect(page.locator(named)).toBeVisible();
  await page.waitForTimeout(SAVED);
  const pieces = await reloadAndWatch(page, named);
  expect(pieces.states).toHaveLength(1);
  expect(pieces.states).not.toContain('missing');
  expect(pieces.shift).toBe(0);
});

test('the history tab and its filters stay after a reload', async ({
  page
}) => {
  await openReady(page, '/fen-history');
  await page.getByText('Archive (0)').click();
  const search = page.getByPlaceholder(/Search FEN/);
  await search.fill('mate in two');
  await page.waitForTimeout(SAVED);
  const { states } = await reloadAndWatch(page, 'main [role="combobox"]');
  expect(states).toHaveLength(1);
  await search.press('End');
  await page.keyboard.type('!');
  await expect(search).toHaveValue('mate in two!');
  await page.getByText('Active (0)').click();
  await expect(search).toHaveValue('');
});

test('an open list is drawn without moving what it holds', async ({ page }) => {
  await page.goto('/fen-history');
  await page.getByRole('combobox').first().click();
  const list = page.locator('[data-state="open"]');
  await expect(list).toBeVisible();
  await expect(list).toHaveCSS('transform', 'none');
  await expect(list).toHaveCSS('transition-property', 'opacity');
});

test('LaTeX Studio brings its export page back after a reload', async ({
  page
}) => {
  await page.goto('/latex');
  await page.getByRole('tab', { name: 'Export' }).click();
  const output = '[class*="exportWorkspace"]';
  await expect(page.locator(output)).toBeVisible();
  await page.waitForTimeout(SAVED);
  const { states, shift } = await reloadAndWatch(page, output);
  expect(states).toHaveLength(1);
  expect(states).not.toContain('missing');
  expect(shift).toBe(0);
});

for (const path of ['/', '/fairy-chess'])
  test(`${path} stays where it was scrolled to after a reload`, async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 660 });
    await page.goto(path);
    await pageSettled(page);
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
    await page.waitForTimeout(SAVED);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html.app-ready')).toBeAttached();
    await pageSettled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
  });
