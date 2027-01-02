import type { Page } from '@playwright/test';

import {
  appReady,
  expect,
  fenInput,
  square,
  test,
  visibleControl
} from './site';

const LONE_KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const KNIGHT_ON_E2 = '4k3/8/8/8/8/8/4N3/4K3 w - - 0 1';
const PAWN_ON_E2 = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
const AFTER_E4 = /^rnbqkbnr\/pppppppp\/8\/8\/4P3\/8\/PPPP1PPP\/RNBQKBNR /;

const storedPosition = (page: Page, fen: string) =>
  page.addInitScript(
    (value) => localStorage.setItem('chess-fen', JSON.stringify(value)),
    fen
  );

async function openHeld(page: Page, path: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/static\/js\/index-[\w-]+\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(path, { waitUntil: 'commit' });
  await expect(page.locator('main h1').first()).toBeAttached();
  return async () => {
    await expect(page.locator('html')).not.toHaveClass(/app-ready/);
    release();
    await appReady(page);
  };
}

async function dragTo(page: Page, from: string, to: string) {
  await square(page, from).hover();
  await page.mouse.down();
  await square(page, to).hover();
}

for (const [visitor, fen] of [
  ['new', null],
  ['returning', LONE_KINGS]
] as const) {
  test(`a button pressed early by a ${visitor} visitor is pressed once`, async ({
    page
  }) => {
    if (fen) await storedPosition(page, fen);
    const start = await openHeld(page, '/');
    const corner = page.locator('[data-row][data-col]').first();
    await expect(corner).toHaveAttribute('data-row', '0');
    await visibleControl(page, 'Flip').click();
    await start();
    await expect(corner).toHaveAttribute('data-row', '7');
    if (fen) await expect(fenInput(page)).toHaveValue(fen);
  });

  test(`a FEN typed early by a ${visitor} visitor is kept`, async ({
    page
  }) => {
    if (fen) await storedPosition(page, fen);
    const start = await openHeld(page, '/');
    await fenInput(page).fill(KNIGHT_ON_E2);
    await start();
    await expect(square(page, 'e2')).toHaveAttribute('aria-label', /knight/i);
    await expect(fenInput(page)).toBeFocused();
    await page.keyboard.type('7');
    await expect(fenInput(page)).toHaveValue(`${KNIGHT_ON_E2}7`);
  });
}

test('a FEN field emptied and left early shows the board position', async ({
  page
}) => {
  await storedPosition(page, LONE_KINGS);
  const start = await openHeld(page, '/');
  await fenInput(page).fill('');
  await fenInput(page).blur();
  await start();
  await expect(fenInput(page)).toHaveValue(LONE_KINGS);
});

test('early keys reach the control that had the focus', async ({ page }) => {
  const start = await openHeld(page, '/fairy-chess');
  const first = page.getByRole('toolbar', { name: 'White and black pieces' });
  await first.press('ArrowRight');
  await first.press('ArrowRight');
  await first.press('ArrowRight');
  await start();
  await expect(
    page.getByRole('toolbar', { name: 'Neutral pieces and markers' })
  ).toBeVisible();
});

test('a palette piece picked early with Enter is picked once', async ({
  page
}) => {
  const start = await openHeld(page, '/');
  await visibleControl(page, 'Place White Queen').press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await start();
  await expect(fenInput(page)).toHaveValue(/^rQbqkbnr\/pppppppp\//);
  await expect(page.getByRole('grid')).toBeFocused();
});

test('a FEN confirmed early with Enter has no line break', async ({ page }) => {
  const start = await openHeld(page, '/');
  await fenInput(page).fill(KNIGHT_ON_E2);
  await fenInput(page).press('Enter');
  await visibleControl(page, 'Flip').click();
  await start();
  const corner = page.locator('[data-row][data-col]').first();
  await expect(corner).toHaveAttribute('data-row', '7');
  await expect(fenInput(page)).not.toBeFocused();
  await expect(fenInput(page)).toHaveValue(KNIGHT_ON_E2);
});

test('a piece dragged early lands on its square', async ({ page }) => {
  const start = await openHeld(page, '/');
  await dragTo(page, 'e2', 'e4');
  await page.mouse.up();
  await start();
  await expect(fenInput(page)).toHaveValue(AFTER_E4);
});

test('a drag begun early can be finished later', async ({ page }) => {
  const start = await openHeld(page, '/');
  await dragTo(page, 'e2', 'e3');
  await start();
  await square(page, 'e4').hover();
  await page.mouse.up();
  await expect(fenInput(page)).toHaveValue(AFTER_E4);
});

test('an early drag moves the piece a returning visitor saw', async ({
  page
}) => {
  await storedPosition(page, PAWN_ON_E2);
  const start = await openHeld(page, '/');
  await dragTo(page, 'e2', 'e4');
  await page.mouse.up();
  await start();
  await expect(fenInput(page)).toHaveValue(/^4k3\/8\/8\/8\/4P3\/8\/8\/4K3 /);
});

test('an early drag never moves a piece the visitor did not see', async ({
  page
}) => {
  await storedPosition(page, KNIGHT_ON_E2);
  const start = await openHeld(page, '/');
  await dragTo(page, 'e2', 'e4');
  await page.mouse.up();
  await visibleControl(page, 'Flip').click();
  await start();
  const corner = page.locator('[data-row][data-col]').first();
  await expect(corner).toHaveAttribute('data-row', '7');
  await expect(fenInput(page)).toHaveValue(KNIGHT_ON_E2);
});

test('an early drag waits for the artwork of the chosen pieces', async ({
  page
}) => {
  await storedPosition(page, PAWN_ON_E2);
  await page.addInitScript(() =>
    localStorage.setItem('chess-piece-style', '"merida"')
  );
  await page.route(/\/pieces\/merida\//, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  const start = await openHeld(page, '/');
  await dragTo(page, 'e2', 'e4');
  await page.mouse.up();
  await start();
  await expect(fenInput(page)).toHaveValue(/^4k3\/8\/8\/8\/4P3\/8\/8\/4K3 /);
});

for (const [mark, from, to] of [
  ['an arrow', 'a3', 'e4'],
  ['a circle', 'e4', 'e4']
] as const)
  test(`${mark} drawn early is on the board`, async ({ page }) => {
    const start = await openHeld(page, '/');
    await square(page, from).hover();
    await page.mouse.down({ button: 'right' });
    await square(page, to).hover();
    await page.mouse.up({ button: 'right' });
    await start();
    await page
      .getByRole('link', { name: 'Download or export board' })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page.getByLabel('Arrows and Highlights')).toBeChecked();
  });

test('a box ticked early stays ticked', async ({ page }) => {
  const start = await openHeld(page, '/export');
  const option = page.getByLabel('Board Frame');
  const before = await option.isChecked();
  await option.click();
  await start();
  await expect(option).toBeChecked({ checked: !before });
});

test('a sign-in form sent early never puts the password in the address', async ({
  page
}) => {
  const visited: string[] = [];
  page.on('request', (request) => visited.push(request.url()));
  const start = await openHeld(page, '/auth/sign-in');
  await page.locator('input[name="email"]').fill('a@example.com');
  await page.locator('input[type="password"]').fill('early-secret-1');
  await page.locator('input[type="password"]').press('Enter');
  await start();
  await expect
    .poll(() => visited.some((url) => url.includes('grant_type=password')))
    .toBe(true);
  expect(visited.filter((url) => url.includes('early-secret'))).toEqual([]);
});
