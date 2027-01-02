import {
  expect,
  fenInput,
  openReady,
  square,
  test,
  visibleControl
} from './site';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR';
const AFTER_D4 = 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR';

test.beforeEach(async ({ page }) => {
  await openReady(page, '/');
  await expect(square(page, 'e2').locator('img')).toBeVisible();
});

test('a piece can be dragged to another square', async ({ page }) => {
  await square(page, 'e2').hover();
  await page.mouse.down();
  await square(page, 'e3').hover();
  await square(page, 'e4').hover();
  await page.mouse.up();
  await expect(fenInput(page)).toHaveValue(new RegExp(`^${AFTER_E4} `));
});

test('an emptied FEN field returns to the board and survives a reload', async ({
  page
}) => {
  await fenInput(page).fill(`${AFTER_E4} b KQkq - 0 1`);
  await expect(square(page, 'e4').locator('img')).toBeVisible();
  for (const text of ['', 'wrong']) {
    await fenInput(page).fill(text);
    await fenInput(page).blur();
    await expect(fenInput(page)).toHaveValue(
      text || new RegExp(`^${AFTER_E4} `)
    );
  }
  await page.reload();
  await expect(fenInput(page)).toHaveValue(new RegExp(`^${AFTER_E4} `));
  await expect(square(page, 'e4').locator('img')).toBeVisible();
});

test('a piece can be moved with two taps or clicks', async ({
  page,
  hasTouch
}) => {
  for (const name of ['d2', 'd4']) {
    if (hasTouch) await square(page, name).tap();
    else await square(page, name).click();
  }
  await expect(fenInput(page)).toHaveValue(new RegExp(`^${AFTER_D4} `));
});

test('Stockfish starts and reports a searched depth', async ({ page }) => {
  await visibleControl(page, 'Computer analysis').click();
  await expect(page.getByText(/Depth \d+/).first()).toBeVisible();
});

test('the board image is copied to the clipboard', async ({
  page,
  context,
  browserName
}) => {
  if (browserName === 'chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await visibleControl(page, 'Copy board image to clipboard').click();
  await expect(visibleControl(page, 'Board image copied')).toBeVisible();
});
