import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';

import {
  assertBoardArtwork,
  boardImagesReady,
  getPieceKey,
  waitForPieceImage
} from '@/lib/pieces/pieceArtwork';

import { restoreStubs } from '@tests/support/globals';

const image = (complete = true, naturalWidth = 10) =>
  Object.assign(new EventTarget(), {
    complete,
    naturalWidth
  }) as HTMLImageElement;

const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';

describe('piece artwork', () => {
  afterEach(restoreStubs);

  test('letters become a colour and a piece', () => {
    assert.deepEqual(['', 'K', 'q'].map(getPieceKey), [null, 'wK', 'bQ']);
  });

  test('named fairy pieces use their own drawing or their name', () => {
    const doc = [
      'BeginProblem',
      'Pieces White Ka1 Gb1 NAd4',
      'Pieces Black Kh8 Gb8',
      'EndProblem'
    ].join('\n');
    const board = parseFEN(doc);
    assert.deepEqual(
      [board[7]![1], board[0]![1], board[4]![3]].map((cell) =>
        getPieceKey(cell!)
      ),
      ['wQ180', 'bQ180', 'w@NA']
    );
  });

  test('a board is ready when every piece on it is drawn', () => {
    const ready = (wK?: HTMLImageElement, bK?: HTMLImageElement) =>
      boardImagesReady(FEN, {
        ...(wK && { wK }),
        ...(bK && { bK })
      });
    assert.equal(ready(image(), image()), true);
    assert.equal(ready(image()), false);
    assert.equal(ready(image(), image(false)), false);
    assert.equal(ready(image(), image(true, 0)), false);
    assert.equal(ready(image(), image(true, 1)), true);
    assert.equal(boardImagesReady('not a position', {}), true);
  });

  test('a missing drawing is named before an export', () => {
    const board = parseFEN(FEN);
    assert.doesNotThrow(() =>
      assertBoardArtwork(board, { wK: image(), bK: image() })
    );
    for (const bK of [undefined, image(false), image(true, 0)])
      assert.throws(
        () => assertBoardArtwork(board, { wK: image(), ...(bK && { bK }) }),
        /^Error: The .*king.* artwork could not be loaded\. Check your internet connection and try again\.$/i
      );
  });

  test('waiting ends on load, on error or after two seconds', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    await waitForPieceImage(image());
    for (const end of ['load', 'error', 'timeout']) {
      const pending = image(false);
      const released = t.mock.method(pending, 'removeEventListener');
      let done = false;
      const wait = waitForPieceImage(pending).then(() => {
        done = true;
      });
      t.mock.timers.tick(1999);
      await Promise.resolve();
      assert.equal(done, false, end);
      if (end === 'timeout') t.mock.timers.tick(1);
      else pending.dispatchEvent(new Event(end));
      await wait;
      assert.equal(done, true);
      assert.deepEqual(
        released.mock.calls.map(({ arguments: [type] }) => type),
        ['load', 'error']
      );
    }
  });
});
