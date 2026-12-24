import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { saveExportPageConfig } from '@/modules/export/exportConfig';
import styles from '@/modules/export/styles/board-preview-canvas.module.scss';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const files = () =>
  document.querySelector(`.${styles.files}`)?.textContent ?? null;
const checked = (label: string) =>
  (screen.getByLabelText(label) as unknown as { checked: boolean }).checked;

const saved = {
  fen: '8/8/8/8/8/8/4k3/4K2R w K - 0 1',
  pieceStyle: 'cburnett',
  showCoords: true,
  showThinFrame: false,
  lightSquare: '#ffffff',
  darkSquare: '#000000',
  flipped: true
};

describe('the export page', () => {
  test('starts with coordinates and a frame, seen from White', async () => {
    await visit('/export');
    assert.deepEqual(
      [checked('Show Coordinates'), checked('Board Frame')],
      [true, true]
    );
    assert.equal(files(), 'abcdefgh');
  });

  test('takes over the board the editor handed on', async () => {
    saveExportPageConfig(saved);
    await visit('/export');
    assert.deepEqual(
      [checked('Show Coordinates'), checked('Board Frame')],
      [true, false]
    );
    assert.equal(files(), 'hgfedcba');
  });

  test('keeps a changed option while the settings are visited', async () => {
    saveExportPageConfig(saved);
    await visit('/export');
    user.click(screen.getByLabelText('Show Coordinates'));
    await settle();
    assert.equal(files(), null);
    user.click(screen.getByRole('tab', { name: 'Export Settings' }));
    await settle(50);
    user.click(screen.getByRole('tab', { name: 'Board Style' }));
    await settle(50);
    assert.equal(checked('Show Coordinates'), false);
    assert.equal(files(), null);
  });
});
