import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import columnStyles from '@/views/advancedFen/styles/interactive-board-column.module.scss';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const summary = () =>
  document.querySelector(`.${columnStyles.summary}`)?.textContent ?? null;

async function batch(tab: string, ...fens: string[]) {
  await visit('/advanced-fen');
  for (const [index, fen] of fens.entries())
    user.type(
      screen.getByRole('textbox', { name: `Position ${index + 1}` }),
      fen
    );
  await waitFor(
    () =>
      document
        .querySelector('main')!
        .textContent.includes(`${fens.length} valid`),
    'the valid positions'
  );
  user.click(screen.getByRole('tab', { name: tab }));
  await settle(50);
}

describe('beside the batch preview', () => {
  test('the export settings are summed up', async () => {
    await batch('Export Settings', LOYD, START);
    assert.equal(summary(), 'Size8cmQuality2xFormatjpg and pngNamePosition-1');
    user.click(button('PNG'));
    await settle();
    assert.equal(summary(), 'Size8cmQuality2xFormatjpgNamePosition-1');
    user.click(button('SVG'));
    user.click(button('PNG'));
    user.click(button('4 cm'));
    await settle();
    assert.equal(
      summary(),
      'Size4cmQuality2xFormatjpg, png and svgNamePosition-1'
    );
    user.click(button('Next'));
    await settle();
    assert.equal(
      summary(),
      'Size8cmQuality2xFormatjpg, png and svgNamePosition-2'
    );
  });

  test('the preview has display options in place of the summary', async () => {
    await batch('Board Style & Preview', LOYD);
    assert.equal(summary(), null);
    assert.equal(
      document.querySelector('main')!.textContent.includes('Coordinates'),
      true
    );
    assert.equal(screen.queryByRole('button', { name: 'Play' }), null);
  });

  test('every valid position opens in the studio', async () => {
    await batch('Board Style & Preview', LOYD, START);
    user.click(button('Open all 2 in LaTeX Studio'));
    await waitFor(
      () => screen.queryByRole('checkbox', { name: 'Select diagram 2' }),
      'the diagrams in the studio'
    );
    assert.equal(location.pathname, '/latex');
  });

  test('a single position is not counted', async () => {
    await batch('Board Style & Preview', LOYD);
    assert.equal(button('Open in LaTeX Studio').disabled, false);
  });
});
