import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { EXPORT_CONFIG_KEY } from '@/modules/export/exportConfig';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

const FAIRY = '8/8/8/3*2q4/8/8/8/K6k w - - 0 1';

beforeEach(resetBrowser);
afterEach(cleanup);

const fenField = () =>
  screen.getByRole('textbox', { name: 'FEN notation input' });
const typeFen = async (fen: string) => {
  user.type(fenField(), fen);
  await actAsync(() => settle(350));
};
const schemas = () =>
  [...document.querySelectorAll('script[type="application/ld+json"]')]
    .flatMap(({ textContent }) => [JSON.parse(textContent)].flat() as unknown[])
    .map((schema) => (schema as { '@type': string })['@type']);

describe('the editor page', () => {
  test('describes the home page and the fairy page apart', async () => {
    await visit('/');
    assert.equal(document.querySelectorAll('.homeWorkspace').length, 1);
    const home = schemas();
    cleanup();
    await visit('/fairy-chess');
    assert.equal(document.querySelectorAll('.homeWorkspace').length, 0);
    assert.deepEqual(
      [home, schemas()],
      [['WebSite', 'SoftwareApplication'], ['SoftwareApplication']]
    );
  });

  test('a fairy position typed at home opens the fairy page', async () => {
    await visit('/');
    await typeFen(FAIRY);
    assert.equal(location.pathname, '/fairy-chess');
    assert.equal(fenField().value, FAIRY);
  });

  test('downloading keeps the look of the board', async () => {
    await visit('/');
    user.click(
      screen.getAllByRole('link', { name: 'Download or export board' })[0]!
    );
    assert.deepEqual(JSON.parse(sessionStorage.getItem(EXPORT_CONFIG_KEY)!), {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      pieceStyle: 'cburnett',
      showCoords: true,
      showThinFrame: true,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false
    });
  });
});
