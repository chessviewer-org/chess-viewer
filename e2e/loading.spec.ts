import { expect, pageSettled, test } from './site';

const SLOW_FILE = 4000;

for (const route of ['/', '/fairy-chess', '/latex', '/docs'])
  test(`${route} asks for its styles before its scripts`, async ({
    request
  }) => {
    const html = await (await request.get(route)).text();
    const scripts = html.match(/<link rel="modulepreload"[^>]*>/g) ?? [];
    expect(scripts.length).toBeGreaterThan(1);
    expect(
      scripts.filter((tag) => !tag.includes('fetchpriority="low"'))
    ).toEqual([]);
  });

test('LaTeX Studio has its dialogs ready before they are opened', async ({
  page
}) => {
  await page.goto('/latex');
  await page.waitForFunction(() => {
    const loaded = performance.getEntriesByType('resource');
    return ['ProjectsDialog', 'AddDiagramDialog', 'DocumentWorkspace'].every(
      (panel) => loaded.some(({ name }) => name.includes(`/js/${panel}-`))
    );
  });
  await pageSettled(page);
  await page.route(/\/static\//, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_FILE));
    await route.continue();
  });
  const atOnce = { timeout: SLOW_FILE / 2 };
  await page.getByRole('button', { name: 'Projects' }).click();
  await page.getByRole('menuitem', { name: 'Saved projects' }).click();
  await expect(page.getByRole('dialog')).toBeVisible(atOnce);
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Document' }).click();
  await expect(page.locator('[class*="documentWorkspace"]')).toBeVisible(
    atOnce
  );
  await page.getByRole('tab', { name: 'Diagrams' }).click();
  await page.getByRole('button', { name: 'Add diagram' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible(atOnce);
});
