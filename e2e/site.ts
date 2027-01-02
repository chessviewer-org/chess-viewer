import { expect, type Page, test as base } from '@playwright/test';

const HARMLESS = [
  /Unrecognized feature: 'interest-cohort'/,
  /was preloaded using link preload but not used/,
  /not cross-origin isolated because the Cross-Origin-Embedder-Policy/,
  /Cross-Origin-Embedder-Policy header value 'credentialless' is not supported/,
  /execution of microtasks on this page was reordered to avoid unsafe execution/,
  /Layout was forced before the page was fully loaded.*debugger eval code/
];

export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ context, page, baseURL }, use) => {
      const problems: string[] = [];
      await context.route(
        (url) => url.origin !== baseURL && url.protocol.startsWith('http'),
        (route) => route.fulfill({ status: 204 })
      );
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        const text = message.text();
        const matters = ['error', 'warning'].includes(message.type());
        if (matters && !HARMLESS.some((pattern) => pattern.test(text)))
          problems.push(text);
      });
      page.on('requestfailed', (request) => {
        const reason = request.failure()?.errorText ?? '';
        if (!/abort|cancel/i.test(reason))
          problems.push(`${request.url()}: ${reason}`);
      });
      await use(problems);
      expect(problems, 'errors reported by the browser').toEqual([]);
    },
    { auto: true }
  ]
});

export const visibleControl = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name }).filter({ visible: true }).first();

export const fenInput = (page: Page) =>
  page.getByLabel('FEN notation input').filter({ visible: true }).first();

export const square = (page: Page, name: string) => {
  const col = name.charCodeAt(0) - 'a'.charCodeAt(0);
  const row = 8 - Number(name[1]);
  return page
    .locator(`[data-row="${row}"][data-col="${col}"]`)
    .filter({ visible: true })
    .first();
};

export const appReady = (page: Page) =>
  expect(page.locator('html')).toHaveClass(/app-ready/);

export async function openReady(page: Page, path: string) {
  await page.goto(path);
  await appReady(page);
}

export async function pageSettled(page: Page) {
  await page.waitForFunction(() => {
    const QUIET_MS = 500;
    const lastResponse = Math.max(
      0,
      ...performance
        .getEntriesByType('resource')
        .map((entry) => (entry as PerformanceResourceTiming).responseEnd)
    );
    return (
      document.readyState === 'complete' &&
      document.fonts.status === 'loaded' &&
      [...document.images]
        .filter((image) => image.getClientRects().length > 0)
        .every((image) => image.complete) &&
      performance.now() - lastResponse > QUIET_MS
    );
  });
}

export { expect };
