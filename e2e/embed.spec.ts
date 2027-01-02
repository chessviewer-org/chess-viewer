import type { Locator, Page } from '@playwright/test';

import { PRERENDERED_ROUTES } from '@scripts/prerendered-routes.mjs';

import { expect, square, test, visibleControl } from './site';

const FEN = '4k3/8/8/8/8/8/3P4/4K3 w - - 0 1';
const ADDRESS = `/embed?${new URLSearchParams({
  fen: FEN,
  orientation: 'black',
  light: 'ffffff',
  dark: '336699',
  pieces: 'merida'
}).toString()}`;

async function openBlog(page: Page, body: string) {
  const context = page.context();
  const asksForLocalNetwork =
    context.browser()?.browserType().name() === 'chromium';
  const origin = `${asksForLocalNetwork ? 'https' : 'http'}://blog.example`;
  if (asksForLocalNetwork)
    await context.grantPermissions(['local-network-access'], { origin });
  await page.route(`${origin}/post`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Post</title>${body}`
    })
  );
  await page.goto(`${origin}/post`);
}

const valueIn = async (dialog: Locator, name: string) =>
  (await dialog.getByRole('group', { name }).textContent()) ?? '';
const codeIn = (dialog: Locator) => valueIn(dialog, 'Embed on a website');

const sizeOf = async (element: Locator) => {
  const box = await element.boundingBox();
  return box && [Math.round(box.width), Math.round(box.height)];
};

test('the code from the editor shows the board on another website', async ({
  page,
  problems
}) => {
  await page.goto('/');
  await visibleControl(page, 'Share').click();
  const dialog = page.getByRole('dialog', { name: 'Share position' });
  await dialog.getByRole('button', { name: '320 px' }).click();
  const code = await codeIn(dialog);
  expect(code).toContain('width="320"');

  await openBlog(page, `<div style="width:200px">${code}</div>${code}`);
  for (const [index, size] of [200, 320].entries()) {
    const frame = page.locator('iframe').nth(index);
    await frame.scrollIntoViewIfNeeded();
    const board = frame.contentFrame().getByRole('img');
    await expect(board.locator('image')).toHaveCount(32);
    expect(await sizeOf(frame)).toEqual([size, size]);
    expect(await sizeOf(board)).toEqual([size, size]);
  }
  problems.splice(
    0,
    problems.length,
    ...problems.filter((text) => !text.startsWith('Mixed Content'))
  );
});

test('the whole share dialog can be reached on a small screen', async ({
  page
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/');
  await visibleControl(page, 'Share').click();
  const dialog = page.getByRole('dialog', { name: 'Share position' });
  await expect(dialog).toHaveCSS('overflow-y', 'auto');
  const copy = dialog.getByRole('button', { name: 'Copy code' });
  await copy.scrollIntoViewIfNeeded();
  await expect(copy).toBeInViewport({ ratio: 1 });
  expect(
    await dialog.evaluate((node) => node.scrollWidth - node.clientWidth)
  ).toBe(0);
});

test('the link and the code show both ends and are selected whole', async ({
  page
}) => {
  await page.goto('/');
  await visibleControl(page, 'Share').click();
  const dialog = page.getByRole('dialog', { name: 'Share position' });
  for (const name of ['Shareable link', 'Embed on a website']) {
    const value = dialog.getByRole('group', { name }).locator('code');
    const [box, end] = await Promise.all([
      value.boundingBox(),
      value.locator('span').last().boundingBox()
    ]);
    if (!box || !end) throw new Error('the value is not drawn');
    expect(end.x + end.width).toBeLessThanOrEqual(box.x + box.width);
    expect(end.height).toBeLessThanOrEqual(box.height);
    await value.click();
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
      await valueIn(dialog, name)
    );
  }
});

test('a fairy problem is shown on another website and opens whole', async ({
  page,
  context,
  problems
}) => {
  const problem =
    'BeginProblem\nStipulation h#2\nCondition Circe\nRemark ChessViewerSymbols f5=wT\nPieces White Ke1 CYa1 Black Ke8 Neutral Gd5\nEndProblem';
  await page.goto(`/fairy-chess#position=${encodeURIComponent(problem)}`);
  await visibleControl(page, 'Share').click();
  const code = await codeIn(
    page.getByRole('dialog', { name: 'Share position' })
  );
  expect(code).toContain('/embed?popeye=');
  await openBlog(page, code);
  const board = page.frameLocator('iframe').getByRole('img');
  await expect(board.locator('image')).toHaveCount(5);
  const drawn = await board.locator('image').evaluateAll((images) =>
    Promise.all(
      images.map(async (image) => {
        const picture = new Image();
        picture.src = image.getAttribute('href') ?? '';
        await picture.decode();
        return picture.naturalWidth > 0;
      })
    )
  );
  expect(drawn).toEqual([true, true, true, true, true]);
  const opened = context.waitForEvent('page');
  await page.frameLocator('iframe').getByRole('link').click();
  const studio = await opened;
  await expect(studio).toHaveURL(/\/fairy-chess/);
  await expect(square(studio, 'd5')).toHaveAttribute(
    'aria-label',
    /grasshopper/i
  );
  problems.splice(
    0,
    problems.length,
    ...problems.filter((text) => !text.startsWith('Mixed Content'))
  );
});

test('no other page can be framed', async ({ page, baseURL, problems }) => {
  for (const route of [...PRERENDERED_ROUTES, '/no-such-page']) {
    const headers = (await page.request.get(route)).headers();
    expect(headers['x-frame-options'], route).toBe('DENY');
    expect(headers['content-security-policy'], route).toContain(
      "frame-ancestors 'none'"
    );
    expect(headers['x-robots-tag'], route).toBeUndefined();
  }
  const appFiles: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/static/')) appFiles.push(request.url());
  });
  await openBlog(
    page,
    `<iframe src="${baseURL}/settings"></iframe><iframe src="${baseURL}${ADDRESS.replaceAll('&', '&amp;')}"></iframe>`
  );
  await expect(
    page.frameLocator('iframe >> nth=1').getByRole('img')
  ).toBeVisible();
  await expect
    .poll(() => problems.join('\n'))
    .toMatch(/frame-ancestors|X-Frame-Options/i);
  expect(appFiles).toEqual([]);
  problems.splice(0);
});

test('the board page loads only itself and its pieces', async ({
  page,
  baseURL
}) => {
  const requested: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname !== '/favicon.ico') requested.push(pathname);
  });
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('saved data was read');
    };
  });
  const response = await page.goto(ADDRESS);
  const headers = response?.headers() ?? {};
  expect(headers['x-frame-options']).toBeUndefined();
  expect(headers['x-robots-tag']).toBe('noindex');
  expect(headers['content-security-policy']).toMatch(
    /^default-src 'none';.* frame-ancestors \*$/
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex'
  );
  await expect(page.getByRole('img')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(requested.sort()).toEqual([
    '/embed',
    '/piece/merida/bK.svg',
    '/piece/merida/wK.svg',
    '/piece/merida/wP.svg'
  ]);
  expect(await page.context().cookies(baseURL)).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('a click opens the position in the editor', async ({ page, context }) => {
  await page.goto(ADDRESS);
  const opened = context.waitForEvent('page');
  await page.getByRole('link').click();
  const editor = await opened;
  await expect(square(editor, 'd2')).toHaveAttribute('aria-label', /pawn/i);
  await expect(square(editor, 'd7')).not.toHaveAttribute('aria-label', /pawn/i);
});

test('a wrong address shows a message and no board', async ({ page }) => {
  for (const [address, message] of [
    [
      '/embed',
      'The address has no position. Add a FEN after “?fen=” or a Popeye problem after “?popeye=”.'
    ],
    ['/embed?fen=8/8', 'The position is not valid: Board must have 8 ranks.'],
    [
      `${ADDRESS}&dark=1`.replace('dark=336699&', ''),
      'The dark square color must be six hexadecimal digits, such as b58863.'
    ]
  ] as const) {
    await page.goto(address);
    await expect(page.getByRole('alert')).toHaveText(
      `This board cannot be shown. ${message}`
    );
    await expect(page.getByRole('img')).toHaveCount(0);
  }
});
