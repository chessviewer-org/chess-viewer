import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  EXPORT_CONFIG_KEY,
  parseExportPageConfig
} from '@/modules/export/exportConfig';
import { CRYPTO_WALLETS } from '@/views/about/utils/aboutConstants';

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
  clipboard.text = '';
});
afterEach(cleanup);

const fen = () =>
  String(screen.getByRole('textbox', { name: 'FEN notation input' }).value);

describe('donations', () => {
  test('copies the address of the chosen network and says so', async () => {
    await visit('/about');
    user.click(screen.getByRole('tab', { name: /Donate/ }));
    await settle(50);
    const { label, address } = CRYPTO_WALLETS[1];
    user.click(
      screen.getByRole('button', {
        name: `Copy ${label} wallet address to clipboard`
      })
    );
    await waitFor(
      () =>
        screen.queryByRole('button', {
          name: `${label} wallet address copied`
        }),
      'the confirmation'
    );
    assert.equal(clipboard.text, address);
    assert.equal(
      screen
        .getAllByRole('button')
        .filter((button) =>
          button.getAttribute('aria-label')?.endsWith('address copied')
        ).length,
      1
    );
  });
});

const saveAs = async (name: string) => {
  user.click(screen.getByRole('button', { name: 'Save' }));
  await settle();
  user.click(screen.getByRole('menuitem', { name }));
};

describe('fairy studio files', () => {
  test('imports a problem file and saves it as Popeye input', async () => {
    await visit('/fairy-chess');
    user.upload(
      document.querySelector('[aria-label="Popeye, Olive or FEN file"]')!,
      [
        new File(
          [
            'BeginProblem\nStipulation h#2\nPieces White Kf6 Qg6 Black Kh8\nEndProblem'
          ],
          'problem.inp'
        )
      ]
    );
    await waitFor(() => fen().includes('h#2'), 'the imported problem');
    await saveAs('Popeye .inp');
    await waitFor(() => downloads.length === 1, 'the file');
    assert.match(downloads[0]!.name, /\.inp$/);
    assert.match(
      await downloads[0]!.blob!.text(),
      /^BeginProblem[^]*stipulation h#2[^]*EndProblem/
    );
  });

  test('saves an Olive problem again with its solution until it is edited', async () => {
    const olive = (king: string) =>
      `---\nalgebraic:\n  white: [${king}, Qg6]\n  black: [Kh8]\nstipulation: h#2\nsolution: 1.Kh8-g8`;
    await visit('/fairy-chess');
    user.upload(
      document.querySelector('[aria-label="Popeye, Olive or FEN file"]')!,
      [new File([`${olive('Kf6')}\n${olive('Ka9')}`], 'set.olv')]
    );
    await waitFor(() => fen().includes('Kf6'), 'the first problem');
    assert.match(document.body.textContent, /2\. Cannot be shown/);
    await saveAs('Olive .olv');
    await waitFor(() => downloads.length === 1, 'the file');
    assert.equal(downloads[0]!.name, 'fairy-problem.olv');
    assert.equal(
      await downloads[0]!.blob!.text(),
      "---\nalgebraic:\n  white:\n    - Kf6\n    - Qg6\n  black:\n    - Kh8\nstipulation: 'h#2'\nsolution: '1.Kh8-g8'\n"
    );
    assert.equal(
      screen
        .getByRole('button', { name: 'Save' })
        .getAttribute('aria-expanded'),
      'false'
    );
    user.type(document.querySelector('textarea')!, fen().replace('Kf6', 'Kf5'));
    await settle();
    await saveAs('Olive .olv');
    await waitFor(() => downloads.length === 2, 'the second file');
    const edited = await downloads[1]!.blob!.text();
    assert.match(edited, /- Kf5\n/);
    assert.doesNotMatch(edited, /solution/);
  });

  test('keeps the solution of an opened Olive problem after a reload', async () => {
    await visit('/fairy-chess');
    user.upload(
      document.querySelector('[aria-label="Popeye, Olive or FEN file"]')!,
      [
        new File(
          [
            'algebraic: {white: [Ka1], black: [Kh8]}\ncomments: [ChessViewerMarks e4=yellow a1h8=red]\nsolution: kept'
          ],
          'one.olv'
        )
      ]
    );
    await waitFor(() => fen().includes('Ka1'), 'the problem');
    await saveAs('Popeye .inp');
    await waitFor(() => downloads.length === 1, 'the Popeye file');
    assert.match(
      await downloads[0]!.blob!.text(),
      /^remark ChessViewerMarks e4=yellow a1h8=red$/m
    );
    cleanup();
    await visit('/fairy-chess');
    await saveAs('Olive .olv');
    await waitFor(() => downloads.length === 2, 'the Olive file');
    assert.match(await downloads[1]!.blob!.text(), /\nsolution: kept\n/);
    user.upload(
      document.querySelector('[aria-label="Popeye, Olive or FEN file"]')!,
      [
        new File(
          ['BeginProblem\nPieces White Kb1 Black Kh8\nEndProblem'],
          'two.inp'
        )
      ]
    );
    await waitFor(() => fen().includes('Kb1'), 'the second problem');
    await settle(400);
    assert.equal(localStorage.getItem('fairy-olive-entry'), 'null');
  });

  test('edits the number of total invisible pieces in the Problem tab', async () => {
    await visit('/fairy-chess');
    user.upload(
      document.querySelector('[aria-label="Popeye, Olive or FEN file"]')!,
      [
        new File(
          [
            'BeginProblem\nRemark note\nPieces White Ka1 Black Kh8 TotalInvisible 2\nEndProblem'
          ],
          'ti.inp'
        )
      ]
    );
    await waitFor(() => fen().includes('TotalInvisible 2'), 'the problem');
    assert.match(document.body.textContent, /Pieces\(1\+1\) \+ 2 TI/);
    user.click(screen.getByRole('tab', { name: 'Problem' }));
    await waitFor(
      () => document.body.textContent.includes('Total invisible pieces'),
      'the Problem tab'
    );
    const count = screen.getByLabelText('Total invisible pieces');
    assert.equal((count as unknown as { value: string }).value, '2');
    assert.equal(
      (screen.getByLabelText('Remark') as unknown as { value: string }).value,
      'note'
    );
    user.type(count, '0x3');
    await settle();
    user.click(screen.getByRole('button', { name: /^Apply/ }));
    await settle();
    user.click(screen.getByRole('tab', { name: 'Diagram' }));
    await settle();
    assert.match(fen(), /^remark TotalInvisible 3\nremark note$/m);
  });
});

describe('download button of the editor', () => {
  test('hands the position over to the export page', async () => {
    await visit('/');
    user.type(
      screen.getByRole('textbox', { name: 'FEN notation input' }),
      '8/8/8/8/8/8/4k3/4K2R w K - 0 1'
    );
    await settle(100);
    user.click(
      screen.getAllByRole('link', { name: 'Download or export board' })[0]!
    );
    await waitFor(
      () => window.location.pathname === '/export',
      'the export page'
    );
    assert.equal(
      parseExportPageConfig(sessionStorage.getItem(EXPORT_CONFIG_KEY))?.fen,
      '8/8/8/8/8/8/4k3/4K2R w K - 0 1'
    );
  });
});
