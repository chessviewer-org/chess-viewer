import { readFile } from 'node:fs/promises';
import type { Download, Page } from '@playwright/test';

import { readZip } from '@tests/support/readZip';

import {
  expect,
  fenInput,
  openReady,
  square,
  test,
  visibleControl
} from './site';

const FAIRY_POSITION =
  'rnbqkbnr/pppppppp/*1Q*1R*1B*1N*2q*2r*2b*2n/-K-Q-R-B-N-P2/-*1K-*1Q-*2R-*3B-*1N-*2P2/8/PPPPPPPP/RNBQKBNR w - - 0 1';
const LARGEST_SIDE = 4031;
const FILES = ['chessboard.jpg', 'chessboard.png', 'chessboard.svg'];

async function openExportSettings(page: Page) {
  await openReady(page, '/fairy-chess');
  await fenInput(page).fill(FAIRY_POSITION);
  await expect(square(page, 'a5').locator('img')).toBeVisible();
  await page
    .getByRole('link', { name: 'Download or export board' })
    .filter({ visible: true })
    .first()
    .click();
  await page.getByRole('tab', { name: 'Export Settings' }).click();
  for (const name of ['JPEG', 'PNG', 'SVG']) {
    const format = page.getByRole('button', { name, exact: true });
    if ((await format.getAttribute('aria-pressed')) !== 'true')
      await format.click();
  }
  await page.getByRole('button', { name: '4×' }).click();
  await page.getByRole('button', { name: '8 cm' }).click();
}

async function contents(download: Download): Promise<Buffer> {
  return readFile(await download.path());
}

function compareImages(page: Page, images: { type: string; data: string }[]) {
  return page.evaluate(async (sources) => {
    const SIDE = 400;
    const drawn = await Promise.all(
      sources.map(async ({ type, data }) => {
        const image = new Image();
        image.src = `data:${type};base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = SIDE;
        canvas.height = SIDE;
        const context = canvas.getContext('2d')!;
        context.fillStyle = 'white';
        context.fillRect(0, 0, SIDE, SIDE);
        context.drawImage(image, 0, 0, SIDE, SIDE);
        return {
          side: image.naturalWidth,
          pixels: context.getImageData(0, 0, SIDE, SIDE).data
        };
      })
    );
    const [reference] = drawn;
    return drawn.map(({ side, pixels }) => {
      let difference = 0;
      for (const [index, value] of pixels.entries())
        difference += Math.abs(value - reference!.pixels[index]!);
      return { side, difference: difference / pixels.length };
    });
  }, images);
}

test('every format shows the same fairy position at full size', async ({
  page
}) => {
  await openExportSettings(page);
  const downloads: Download[] = [];
  page.on('download', (download) => downloads.push(download));
  await page.getByRole('button', { name: 'Download 3 files' }).click();
  await expect.poll(() => downloads.length, { timeout: 30_000 }).toBe(3);
  const files = new Map<string, Buffer>();
  for (const download of downloads)
    files.set(download.suggestedFilename(), await contents(download));
  expect([...files.keys()].sort()).toEqual(FILES);

  const svg = files.get('chessboard.svg')!.toString('utf8');
  expect(svg).not.toMatch(/<(?:symbol|pattern|image|clipPath)\b/);

  const encoded = (name: string, type: string) => ({
    type,
    data: files.get(name)!.toString('base64')
  });
  const [png, jpeg, vector] = await compareImages(page, [
    encoded('chessboard.png', 'image/png'),
    encoded('chessboard.jpg', 'image/jpeg'),
    encoded('chessboard.svg', 'image/svg+xml')
  ]);
  expect([png!.side, jpeg!.side]).toEqual([LARGEST_SIDE, LARGEST_SIDE]);
  expect(jpeg!.difference).toBeLessThan(3);
  expect(vector!.difference).toBeLessThan(8);
});

test('the ZIP archive holds every selected format', async ({ page }) => {
  await openExportSettings(page);
  const waiting = page.waitForEvent('download');
  await visibleControl(page, /^Download as ZIP archive/).click();
  const archive = readZip(await contents(await waiting));
  expect(
    Object.keys(archive)
      .map((name) => name.split('/').at(-1))
      .sort()
  ).toEqual(FILES);
});
