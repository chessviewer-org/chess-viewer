import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import {
  cleanup,
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
});
afterEach(cleanup);

async function openSettings() {
  await visit('/export');
  user.click(screen.getByRole('tab', { name: 'Export Settings' }));
  await settle(50);
}

function press(name: string) {
  user.click(screen.getByRole('button', { name }));
}

async function download(label: string, count: number) {
  press(label);
  await waitFor(() => downloads.length === count, `${count} downloads`, 5000);
  return Promise.all(
    downloads.map(async ({ name, blob }) => ({
      name,
      bytes: Buffer.from(await blob!.arrayBuffer())
    }))
  );
}

function pixelsPerMetre(png: Buffer) {
  const chunk = png.indexOf('pHYs');
  assert.ok(chunk > 0, 'the PNG carries a pHYs chunk');
  return png.readUInt32BE(chunk + 4);
}

describe('Export Studio', () => {
  test('downloads a JPEG and a PNG sized from the quality and board size', async () => {
    await openSettings();
    press('1×');
    press('4 cm');
    await settle();
    const [jpeg, png] = await download('Download 2 files', 2);
    assert.equal(jpeg!.name, 'chessboard.jpg');
    assert.equal(jpeg!.bytes.toString(), '504x504');
    assert.equal(png!.name, 'chessboard.png');
    assert.equal(pixelsPerMetre(png!.bytes), Math.round(300 / 0.0254));
  });

  test('a higher quality and a larger board give a larger image', async () => {
    await openSettings();
    press('2×');
    press('8 cm');
    await settle();
    const [jpeg, png] = await download('Download 2 files', 2);
    assert.equal(jpeg!.bytes.toString(), '2017x2017');
    assert.equal(pixelsPerMetre(png!.bytes), Math.round(600 / 0.0254));
  });

  test('exports only SVG when it is the single chosen format', async () => {
    await openSettings();
    press('SVG');
    press('JPEG');
    press('PNG');
    await settle();
    assert.deepEqual(
      ['JPEG', 'PNG', 'SVG'].map((format) =>
        screen
          .getByRole('button', { name: format })
          .getAttribute('aria-pressed')
      ),
      ['false', 'false', 'true']
    );
    const [svg] = await download(
      screen
        .getAllByRole('button')
        .find((button) => button.textContent.startsWith('Download'))!
        .textContent,
      1
    );
    assert.equal(svg!.name, 'chessboard.svg');
    const markup = svg!.bytes.toString();
    assert.match(markup, /^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(markup, /<\/svg>$/);
  });

  test('packs every format into one ZIP archive', async () => {
    await openSettings();
    const [archive] = await download(
      'Download as ZIP archive chessboard-export.zip',
      1
    );
    assert.equal(archive!.name, 'chessboard-export.zip');
    assert.equal(
      archive!.bytes.subarray(0, 4).toString('latin1'),
      'PK\u0003\u0004'
    );
    for (const name of ['chessboard.jpg', 'chessboard.png'])
      assert.ok(archive!.bytes.includes(name), name);
  });
});

describe('Export Studio styling and names', () => {
  async function svgAfter(style: () => Promise<void>) {
    await visit('/export');
    await style();
    user.click(screen.getByRole('tab', { name: 'Export Settings' }));
    await settle(50);
    press('SVG');
    press('JPEG');
    press('PNG');
    await settle();
    const [svg] = await download(
      screen
        .getAllByRole('button')
        .find((b) => b.textContent.startsWith('Download'))!.textContent,
      1
    );
    return svg!.bytes.toString();
  }

  test('the chosen theme colours the exported squares', async () => {
    const markup = await svgAfter(async () => {
      press('Apply Blue theme');
      await settle();
    });
    assert.match(markup, /fill="#dee3e6"/);
    assert.match(markup, /fill="#8ca2ad"/);
    assert.doesNotMatch(markup, /fill="#f0d9b5"/);
  });

  test('coordinates can be left out of the export', async () => {
    const withCoordinates = await svgAfter(async () => {});
    assert.match(withCoordinates, />a<\/text>/);
    cleanup();
    sessionStorage.clear();
    downloads.splice(0);
    const without = await svgAfter(async () => {
      user.click(screen.getByLabelText('Show Coordinates'));
      await settle();
    });
    assert.doesNotMatch(without, /<text/);
  });

  test('names each format and warns about characters files cannot use', async () => {
    await openSettings();
    const name = screen.getByRole('textbox', { name: 'File Name' });
    user.type(name, 'Loyd: mate, Study');
    await settle();
    assert.match(
      mainText(),
      /< > : " \/ \\ \| \? \* can't be used in file or folder names\./
    );
    const files = await download('Download 2 files', 2);
    assert.deepEqual(
      files.map((file) => file.name),
      ['Loyd_mate.jpg', 'Study.png']
    );
  });

  test('puts the files in a folder inside the archive once a folder is enabled', async () => {
    await openSettings();
    user.click(screen.getByLabelText('Save the files into a folder'));
    user.type(screen.getByRole('textbox', { name: 'Folder Name' }), 'Problems');
    await settle();
    const [archive] = await download(
      screen
        .getAllByRole('button')
        .find((b) => b.textContent.startsWith('Download'))!.textContent,
      1
    );
    assert.match(archive!.name, /\.zip$/);
    for (const name of ['Problems/chessboard.jpg', 'Problems/chessboard.png'])
      assert.ok(archive!.bytes.includes(name), name);
  });
});

function mainText() {
  return document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');
}
