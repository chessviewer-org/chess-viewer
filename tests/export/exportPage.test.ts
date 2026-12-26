import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { type BoardMarks, NO_MARKS } from '@/modules/board/boardMarks';
import { saveExportPageConfig } from '@/modules/export/exportConfig';
import styles from '@/modules/export/styles/board-preview-canvas.module.scss';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, layout, screen, user } from '@tests/support/domEnvironment';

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
  flipped: true,
  marks: NO_MARKS,
  showMarks: true
};

const MARKS: BoardMarks = {
  shapes: [{ from: [6, 4], to: [4, 4], brush: 'green' }],
  highlights: []
};
const arrowShown = () => {
  const { calls } = document.querySelector('canvas') as unknown as {
    calls: unknown[][];
  };
  const names = calls.map(([name]) => name);
  return names.lastIndexOf('fill') > names.lastIndexOf('setTransform');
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

  test('keeps its heading for screen readers only', async () => {
    await visit('/export');
    assert.deepEqual(
      [...document.querySelectorAll('h1')].map((heading) => [
        heading.textContent,
        heading.className
      ]),
      [['Export Chess Diagram', 'sr-only']]
    );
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

  test('offers the marks of the editor and leaves them out on request', async () => {
    saveExportPageConfig({ ...saved, marks: MARKS });
    await visit('/export');
    layout(document.querySelector<HTMLElement>(`.${styles.preview}`)!, {
      top: 0,
      left: 0,
      width: 400,
      height: 400
    });
    await waitFor(arrowShown, 'the arrow in the preview');
    assert.equal(checked('Arrows and Highlights'), true);
    user.click(screen.getByLabelText('Arrows and Highlights'));
    await waitFor(() => !arrowShown(), 'the preview without the arrow');
    assert.equal(checked('Arrows and Highlights'), false);
  });

  test('has no marks option when the editor had none', async () => {
    saveExportPageConfig(saved);
    await visit('/export');
    assert.equal(screen.queryByText('Arrows and Highlights'), null);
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
