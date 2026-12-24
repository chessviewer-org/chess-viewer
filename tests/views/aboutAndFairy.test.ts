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

describe('fairy studio files', () => {
  test('imports a problem file and saves it as Popeye input', async () => {
    await visit('/fairy-chess');
    user.upload(document.querySelector('[aria-label="Popeye or FEN file"]')!, [
      new File(
        [
          'BeginProblem\nStipulation h#2\nPieces White Kf6 Qg6 Black Kh8\nEndProblem'
        ],
        'problem.inp'
      )
    ]);
    await waitFor(() => fen().includes('h#2'), 'the imported problem');
    user.click(
      screen.getByRole('button', {
        name: 'Save the problem as a Popeye input file'
      })
    );
    await waitFor(() => downloads.length === 1, 'the file');
    assert.match(downloads[0]!.name, /\.inp$/);
    assert.match(
      await downloads[0]!.blob!.text(),
      /^BeginProblem[^]*stipulation h#2[^]*EndProblem/
    );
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
