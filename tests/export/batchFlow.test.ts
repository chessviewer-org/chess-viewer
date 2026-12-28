import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
});
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function mainText() {
  return document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');
}

function slot(number: number) {
  return screen.getByRole('textbox', { name: `Position ${number}` });
}

async function batchWithTwoPositions() {
  await visit('/advanced-fen');
  user.type(slot(1), LOYD);
  user.type(slot(2), START);
  await waitFor(() => mainText().includes('2 valid'), 'two valid positions');
}

async function openTab(name: string) {
  const tab = screen.getByRole('tab', { name });
  user.click(tab);
  await waitFor(
    () => tab.getAttribute('aria-selected') === 'true',
    `the ${name} tab`
  );
  await settle(50);
}

describe('Batch Export positions', () => {
  test('validates every slot and opens a fresh one after the last', async () => {
    await batchWithTwoPositions();
    user.type(slot(3), 'xx');
    await waitFor(
      () => mainText().includes('2 valid · 1 invalid'),
      'the count'
    );
    const describedBy = slot(3).getAttribute('aria-describedby') ?? '';
    assert.equal(
      document.querySelector(`#${describedBy}`)?.textContent,
      'The board must have 8 ranks.'
    );
    assert.equal(slot(3).getAttribute('aria-invalid'), 'true');
    assert.equal(slot(4).value, '');
    user.click(screen.getByRole('button', { name: 'Remove position 3' }));
    await waitFor(
      () => !mainText().includes('invalid'),
      'the invalid slot removed'
    );
    assert.match(mainText(), /2 valid/);
  });

  test('copies a filled slot and offers no copy for an empty one', async () => {
    await batchWithTwoPositions();
    assert.equal(
      screen.queryByRole('button', { name: 'Copy position 3' }),
      null
    );
    const copy = screen.getByRole('button', { name: 'Copy position 2' });
    user.click(copy);
    await waitFor(
      () => copy.querySelector('.lucide-check') !== null,
      'the copy marked done'
    );
    assert.equal(clipboard.text, START);
  });

  test('shows nothing to preview until a position is valid', async () => {
    await visit('/advanced-fen');
    await openTab('Board Style & Preview');
    assert.match(mainText(), /No valid positions to preview/);
    user.click(screen.getByRole('button', { name: 'Go to Positions' }));
    await settle();
    assert.equal(
      screen
        .getByRole('tab', { name: 'Positions' })
        .getAttribute('aria-selected'),
      'true'
    );
  });
});

describe('Batch Export preview and download', () => {
  test('steps through the valid positions in the preview', async () => {
    await batchWithTwoPositions();
    await openTab('Board Style & Preview');
    assert.match(mainText(), /1 \/ 2/);
    user.click(screen.getByRole('button', { name: 'Next' }));
    await settle();
    assert.match(mainText(), /2 \/ 2/);
    user.click(screen.getByRole('button', { name: 'Previous' }));
    await settle();
    assert.match(mainText(), /1 \/ 2/);
  });

  test('downloads the active board in each chosen format', async () => {
    await batchWithTwoPositions();
    await openTab('Export Settings');
    user.click(screen.getByRole('button', { name: 'Download active (1)' }));
    await waitFor(() => downloads.length === 2, 'two downloads', 5000);
    assert.deepEqual(
      downloads.map(({ name }) => name),
      ['Position-1.jpg', 'Position-1.png']
    );
  });

  test('names a range of boards and zips them together', async () => {
    await batchWithTwoPositions();
    await openTab('Export Settings');
    user.type(screen.getByRole('textbox', { name: 'File Name' }), 'Tactic');
    await waitFor(
      () => mainText().includes('Preview for Board 1:Tactic-1'),
      'the naming preview'
    );
    user.click(screen.getByRole('button', { name: 'Download ZIP (2)' }));
    await waitFor(() => downloads.length === 1, 'the archive', 5000);
    const bytes = Buffer.from(await downloads[0]!.blob!.arrayBuffer());
    assert.match(downloads[0]!.name, /\.zip$/);
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'PK\u0003\u0004');
    for (const name of [
      'Tactic-1.jpg',
      'Tactic-1.png',
      'Tactic-2.jpg',
      'Tactic-2.png'
    ])
      assert.ok(bytes.includes(name), name);
  });
});

describe('Batch Export board settings', () => {
  function press(name: string) {
    user.click(screen.getByRole('button', { name }));
  }

  async function svgOnly() {
    await openTab('Export Settings');
    const wanted = { SVG: 'true', JPEG: 'false', PNG: 'false' };
    for (const format of Object.keys(wanted)) press(format);
    await waitFor(
      () =>
        Object.entries(wanted).every(
          ([name, pressed]) =>
            screen
              .getByRole('button', { name })
              .getAttribute('aria-pressed') === pressed
        ),
      'only SVG chosen'
    );
  }

  async function zipped() {
    user.click(screen.getByRole('button', { name: 'Download ZIP (2)' }));
    await waitFor(() => downloads.length === 1, 'the archive', 5000);
    return Buffer.from(await downloads[0]!.blob!.arrayBuffer());
  }

  function lightSquares(zip: Buffer) {
    return Object.fromEntries(
      Object.entries(unzipSync(zip)).map(([name, bytes]) => [
        name,
        /#dee3e6|#f0d9b5/.exec(strFromU8(bytes))?.[0]
      ])
    );
  }

  test('downloads the active board as SVG only', async () => {
    await batchWithTwoPositions();
    await svgOnly();
    user.click(screen.getByRole('button', { name: 'Download active (1)' }));
    await waitFor(() => downloads.length === 1, 'one download', 5000);
    assert.equal(downloads[0]!.name, 'Position-1.svg');
  });

  test('a custom board size scales the exported image', async () => {
    await batchWithTwoPositions();
    await openTab('Export Settings');
    press('1×');
    user.type(
      screen.getByLabelText('Custom board size in centimetres (4 to 8)'),
      '5'
    );
    await settle();
    press('PNG');
    await settle();
    user.click(screen.getByRole('button', { name: 'Download active (1)' }));
    await waitFor(() => downloads.length === 1, 'one download', 5000);
    assert.equal(await downloads[0]!.blob!.text(), '627x627');
    downloads.splice(0);
    press('4 cm');
    await settle();
    user.click(screen.getByRole('button', { name: 'Download active (1)' }));
    await waitFor(() => downloads.length === 1, 'one download', 5000);
    assert.equal(await downloads[0]!.blob!.text(), '500x500');
  });

  test('a theme styles only the current board unless applied to all', async () => {
    await batchWithTwoPositions();
    await openTab('Board Style & Preview');
    press('Apply Blue theme');
    await settle();
    await svgOnly();
    const separate = await zipped();
    assert.deepEqual(lightSquares(separate), {
      'Position-1/Position-1.svg': '#dee3e6',
      'Position-2/Position-2.svg': '#f0d9b5'
    });
  });

  test('applying to all positions styles every board', async () => {
    await batchWithTwoPositions();
    await svgOnly();
    await openTab('Board Style & Preview');
    press('Apply Blue theme');
    await settle();
    user.click(screen.getByLabelText('Apply to All Positions'));
    await settle();
    await openTab('Export Settings');
    const check = document.querySelector('.chainCheck')!;
    assert.equal(check.getAttribute('stroke-width'), '3');
    assert.deepEqual(lightSquares(await zipped()), {
      'Position-1/Position-1.svg': '#dee3e6',
      'Position-2/Position-2.svg': '#dee3e6'
    });
  });

  test('a theme chosen while applied to all styles the current board and unlinks it', async () => {
    await batchWithTwoPositions();
    await openTab('Board Style & Preview');
    user.click(screen.getByLabelText('Apply to All Positions'));
    await settle();
    press('Apply Blue theme');
    await settle();
    assert.equal(
      screen.getByLabelText('Apply to All Positions').checked,
      false
    );
    await svgOnly();
    user.click(screen.getByRole('button', { name: 'Download active (1)' }));
    await waitFor(() => downloads.length === 1, 'one download', 5000);
    assert.match(await downloads[0]!.blob!.text(), /#dee3e6/);
  });

  test('each board keeps its own colours while stepping between them', async () => {
    await batchWithTwoPositions();
    await svgOnly();
    await openTab('Board Style & Preview');
    press('Apply Blue theme');
    await settle();
    for (const step of ['Next', 'Previous', 'Next']) {
      press(step);
      await settle();
    }
    await openTab('Export Settings');
    assert.deepEqual(lightSquares(await zipped()), {
      'Position-1/Position-1.svg': '#dee3e6',
      'Position-2/Position-2.svg': '#f0d9b5'
    });
  });

  test('the first board opens in the last used colours', async () => {
    localStorage.setItem(
      'chess-theme',
      JSON.stringify({ light: '#dee3e6', dark: '#8ca2ad' })
    );
    await batchWithTwoPositions();
    await svgOnly();
    user.click(screen.getByRole('button', { name: 'Download active (1)' }));
    await waitFor(() => downloads.length === 1, 'one download', 5000);
    assert.match(await downloads[0]!.blob!.text(), /#dee3e6/);
  });

  test('display options and piece set are remembered per board', async () => {
    await batchWithTwoPositions();
    await svgOnly();
    const before = strFromU8(
      unzipSync(await zipped())['Position-1/Position-1.svg']!
    );
    downloads.splice(0);
    await openTab('Board Style & Preview');
    user.click(screen.getByLabelText('Show Coordinates'));
    user.click(screen.getByRole('button', { name: 'Merida' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Next' }));
    await settle();
    assert.equal(screen.getByLabelText('Show Coordinates').checked, true);
    assert.equal(
      screen
        .getByRole('button', { name: 'Classic (CBurnett)' })
        .getAttribute('aria-pressed'),
      'true'
    );
    user.click(screen.getByRole('button', { name: 'Previous' }));
    await settle();
    assert.equal(screen.getByLabelText('Show Coordinates').checked, false);
    assert.equal(
      screen
        .getByRole('button', { name: 'Merida' })
        .getAttribute('aria-pressed'),
      'true'
    );
    await openTab('Export Settings');
    const files = unzipSync(await zipped());
    const first = strFromU8(files['Position-1/Position-1.svg']!);
    assert.equal(first.includes('<text'), false);
    assert.notEqual(
      first.replaceAll(/<text[^]*?<\/text>/g, ''),
      before.replaceAll(/<text[^]*?<\/text>/g, '')
    );
    assert.equal(
      strFromU8(files['Position-2/Position-2.svg']!).match(/<text/g)?.length,
      16
    );
  });
});

describe('Batch Export import and clear', () => {
  const importFile = (file: File) =>
    user.upload(screen.getByLabelText('Popeye, Olive or FEN file'), [file]);

  function bodyText() {
    return document.body.textContent.replaceAll(/\s+/g, ' ');
  }

  test('imports the valid positions of a file and reports the skipped ones', async () => {
    await visit('/advanced-fen');
    importFile(
      new File([`${LOYD}\nnot a position\n${START}\n`], 'problems.fen')
    );
    await waitFor(
      () => mainText().includes('2 valid'),
      'two imported positions'
    );
    assert.match(bodyText(), /Added 2 from problems\.fen; skipped 1\./);
  });

  test('a file without new positions is refused', async () => {
    await batchWithTwoPositions();
    importFile(new File([`${LOYD}\n`], 'again.fen'));
    await waitFor(
      () => bodyText().includes('again.fen has no new valid positions.'),
      'the refusal'
    );
    assert.match(mainText(), /2 valid/);
  });

  test('a file over 1 MB is refused before reading', async () => {
    await visit('/advanced-fen');
    importFile(new File(['x'.repeat(1024 * 1024 + 1)], 'huge.fen'));
    await waitFor(
      () =>
        bodyText().includes('Choose a Popeye, Olive or FEN file up to 1 MB.'),
      'the size error'
    );
    assert.match(mainText(), /0 valid/);
  });

  test('Clear all asks once more before removing every position', async () => {
    await batchWithTwoPositions();
    const clear = screen.getByRole('button', { name: 'Clear all' });
    clear.focus();
    user.click(clear);
    await settle();
    assert.equal(clear.textContent, 'Confirm clear');
    clear.blur();
    await settle();
    assert.equal(clear.textContent, 'Clear all');
    user.click(clear);
    await settle();
    user.click(screen.getByRole('button', { name: 'Confirm clear' }));
    await waitFor(() => mainText().includes('0 valid'), 'the cleared list');
    assert.equal(
      screen.getByRole('button', { name: 'Clear all' }).disabled,
      true
    );
  });
});
