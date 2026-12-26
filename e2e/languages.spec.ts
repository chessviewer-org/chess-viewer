import { expect, pageSettled, test } from './site';

const LANGUAGES = [
  ['az', 'Azərbaycanca', 'Lövhə görünüşü'],
  ['tr', 'Türkçe', 'Tahta stili'],
  ['ru', 'Русский', 'Стиль доски'],
  ['de', 'Deutsch', 'Brettstil'],
  ['fr', 'Français', 'Style de l’échiquier'],
  ['ar', 'العربية', 'نمط الرقعة']
] as const;

test('a language chosen in the account menu stays after a reload', async ({
  page
}) => {
  await page.goto('/');
  await pageSettled(page);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Languages' }).click();
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click();
  const menu = page.getByRole('button', { name: 'Kontomenü' });
  await expect(menu).toBeVisible();
  await pageSettled(page);
  await page.reload();
  await expect(menu).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await menu.click();
  await page.getByRole('menuitem', { name: 'Sprachen' }).click();
  await expect(
    page.getByRole('menuitemradio', { name: 'Deutsch' })
  ).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(
    page.getByRole('button', { name: 'Account menu' })
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await pageSettled(page);
});

test('the handbook changes its language without loading the page again', async ({
  page
}) => {
  await page.goto('/docs/editor');
  await pageSettled(page);
  await page.evaluate(() => {
    document.body.setAttribute('data-kept', 'yes');
  });
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Languages' }).click();
  await page.getByRole('menuitemradio', { name: 'Azərbaycanca' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Standart redaktor' })
  ).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-kept', 'yes');
  await page.getByRole('link', { name: 'LaTeX studiyası' }).first().click();
  await expect(page).toHaveURL(/\/docs\/latex$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'LaTeX studiyası'
  );
  await pageSettled(page);
});

const OTHER_PAGES = [
  '/docs/shortcuts',
  '/docs/settings',
  '/about',
  '/about?tab=changelog',
  '/fairy-chess',
  '/advanced-fen',
  '/latex',
  '/fen-history',
  '/settings',
  '/auth/sign-in'
];

for (const [code, name] of LANGUAGES)
  test(`${name} fits every other page`, async ({ page }) => {
    await page.addInitScript((value) => {
      localStorage.setItem('cv_language', value);
    }, code);
    for (const path of OTHER_PAGES) {
      await page.goto(path);
      await pageSettled(page);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      for (const width of [320, 768, 1024]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(overflow, `${path} at ${width}`).toBeLessThanOrEqual(0);
      }
    }
  });

for (const [code, name, boardStyle] of LANGUAGES)
  test(`${name} fits the editor and the export page`, async ({ page }) => {
    await page.addInitScript((value) => {
      localStorage.setItem('cv_language', value);
    }, code);
    for (const path of ['/', '/export']) {
      await page.goto(path);
      await pageSettled(page);
      await expect(page.locator('html')).toHaveAttribute(
        'dir',
        code === 'ar' ? 'rtl' : 'ltr'
      );
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(overflow, `${path} at ${width}`).toBeLessThanOrEqual(0);
      }
    }
    await expect(page.getByRole('tab', { name: boardStyle })).toBeVisible();
  });
