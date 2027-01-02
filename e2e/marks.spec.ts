import { readFile } from 'node:fs/promises';
import type { Download, Page } from '@playwright/test';

import { expect, openReady, square, test } from './site';

const ARROW = [21, 120, 27];
const LIGHT = [240, 217, 181];
const SQUARES = 8;

async function drawArrow(page: Page, from: string, to: string) {
  const points = [];
  for (const name of [from, to]) {
    const box = (await square(page, name).boundingBox())!;
    points.push([box.x + box.width / 2, box.y + box.height / 2] as const);
  }
  const [start, end] = points as [
    readonly [number, number],
    readonly [number, number]
  ];
  await page.mouse.move(...start);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(...end, { steps: 5 });
  await page.mouse.up({ button: 'right' });
}

async function exportFiles(page: Page) {
  await page.getByRole('tab', { name: 'Export Settings' }).click();
  const svg = page.getByRole('button', { name: 'SVG', exact: true });
  if ((await svg.getAttribute('aria-pressed')) !== 'true') await svg.click();
  const downloads: Download[] = [];
  const collect = (download: Download) => downloads.push(download);
  page.on('download', collect);
  await page.getByRole('button', { name: 'Download 3 files' }).click();
  await expect.poll(() => downloads.length, { timeout: 30_000 }).toBe(3);
  page.off('download', collect);
  const types = { jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml' };
  const files = new Map<string, string>();
  for (const download of downloads) {
    const extension = download.suggestedFilename().split('.').at(-1)!;
    const data = (await readFile(await download.path())).toString('base64');
    files.set(
      extension,
      `data:${types[extension as keyof typeof types]};base64,${data}`
    );
  }
  return files;
}

function colorAt(page: Page, source: string, col: number, row: number) {
  return page.evaluate(
    async ([src, x, y, squares]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1050;
      const context = canvas.getContext('2d')!;
      context.fillStyle = 'white';
      context.fillRect(0, 0, 1050, 1050);
      context.drawImage(image, 0, 0, 1050, 1050);
      const side = 1000 / squares;
      return [
        ...context.getImageData(50 + x * side, y * side, 1, 1).data.slice(0, 3)
      ];
    },
    [source, col, row, SQUARES] as const
  );
}

const blended = ARROW.map((value, index) => value * 0.8 + LIGHT[index]! * 0.2);
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.max(...a.map((value, index) => Math.abs(value - b[index]!)));

test('an arrow drawn in the editor is exported until it is unticked', async ({
  page
}) => {
  await openReady(page, '/');
  await expect(square(page, 'e2').locator('img')).toBeVisible();
  await drawArrow(page, 'a3', 'e4');
  await page
    .getByRole('link', { name: 'Download or export board' })
    .filter({ visible: true })
    .first()
    .click();
  const option = page.getByLabel('Arrows and Highlights');
  await expect(option).toBeChecked();

  const [headCol, headRow] = [4.3, 4.55];
  for (const [type, source] of await exportFiles(page))
    expect(
      distance(await colorAt(page, source, headCol, headRow), blended),
      `${type} with the arrow`
    ).toBeLessThan(12);

  await page.getByRole('tab', { name: 'Board Style' }).click();
  await option.uncheck();
  for (const [type, source] of await exportFiles(page))
    expect(
      distance(await colorAt(page, source, headCol, headRow), LIGHT),
      `${type} without the arrow`
    ).toBeLessThan(12);
});

test('on a phone the three display options stand in one column', async ({
  page
}) => {
  await openReady(page, '/');
  await expect(square(page, 'e2').locator('img')).toBeVisible();
  await drawArrow(page, 'a3', 'e4');
  await page
    .getByRole('link', { name: 'Download or export board' })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.getByLabel('Arrows and Highlights')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });

  const boxes = [];
  for (const name of [
    'Show Coordinates',
    'Board Frame',
    'Arrows and Highlights'
  ])
    boxes.push((await page.getByLabel(name).boundingBox())!);
  const [first, second, third] = boxes.map(({ x, y }) => ({ x, y }));
  expect([second?.x, third?.x]).toEqual([first?.x, first?.x]);
  expect(second!.y).toBeGreaterThan(first!.y);
  expect(third!.y - second!.y).toBeCloseTo(second!.y - first!.y, 0);
});

test('the export page has no marks option for a clean board', async ({
  page
}) => {
  await page.goto('/');
  await page
    .getByRole('link', { name: 'Download or export board' })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.getByLabel('Show Coordinates')).toBeVisible();
  await expect(page.getByLabel('Arrows and Highlights')).toHaveCount(0);
});
