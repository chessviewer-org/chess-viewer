import type { Page } from '@playwright/test';

import { expect, pageSettled, test } from './site';

const WIDTHS = [320, 390, 600, 640, 768, 908, 941, 1280, 1920];

function edges(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const { left, right, top } = document
        .querySelector(selector)!
        .getBoundingClientRect();
      return { left, right, top };
    };
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      board: box('[data-studio="board"]'),
      panel: box('[data-studio="panel"]'),
      canvas: box('[data-studio="board"] canvas'),
      option: box('[data-studio="board"] input[type="checkbox"]')
    };
  });
}

test('the board lines up with its options and the panel at every width', async ({
  page
}) => {
  await page.goto('/export');
  await pageSettled(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const { overflow, board, panel, canvas, option } = await edges(page);
    expect(overflow, `${width}: overflow`).toBeLessThanOrEqual(0);
    expect(
      Math.abs(option.left - canvas.left),
      `${width}: options and board`
    ).toBeLessThanOrEqual(2);
    if (panel.top === board.top) {
      expect(panel.left, `${width}: columns`).toBeGreaterThan(board.right);
    } else {
      expect([board.left, board.right], `${width}: edges`).toEqual([
        panel.left,
        panel.right
      ]);
    }
  }
});

test('a colour theme is typed, dropped, then saved with Enter', async ({
  page
}) => {
  await page.goto('/export');
  await pageSettled(page);
  const add = page.getByRole('button', { name: 'Create a custom theme' });
  const next = page
    .getByRole('navigation', { name: 'Board theme pages' })
    .getByRole('button', { name: 'Next page' });
  const openEditor = async () => {
    if (!(await add.isVisible())) await next.click();
    await add.click();
  };
  const light = page.getByRole('button', { name: /^Light square/ });
  const hex = page.getByRole('textbox', { name: 'Hex colour' });

  await openEditor();
  await expect(light).toBeFocused();
  const before = await hex.inputValue();
  await hex.fill('#123456');
  await expect(light).toHaveAccessibleName('Light square #123456');
  await hex.fill('#12');
  await hex.blur();
  await expect(hex).toHaveValue('#123456');
  await page
    .getByRole('button', { name: 'Close and return to presets' })
    .click();

  await openEditor();
  await expect(hex).toHaveValue(before);
  await hex.fill('#123456');
  const name = page.getByRole('textbox', { name: 'Theme name' });
  await name.fill('Night');
  await name.press('Enter');
  await expect(name).toHaveCount(0);
  if (!(await add.isVisible())) await next.click();
  await expect(
    page.getByRole('button', { name: 'Apply Night theme' })
  ).toHaveAttribute('aria-pressed', 'true');
});
