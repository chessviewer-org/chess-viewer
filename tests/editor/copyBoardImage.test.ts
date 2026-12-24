import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { useCopyBoardImage } from '@/modules/editor/hooks/useCopyBoardImage';

import { renderHook } from '@tests/support/dom';
import {
  captureConsole,
  restoreStubs,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';

import '@tests/support/domEnvironment';

type BoardState = Parameters<typeof useCopyBoardImage>[0];

const state = (fen: string) =>
  ({
    fen,
    pieceStyle: 'cburnett',
    boardSize: 4,
    exportQuality: 1,
    lightSquare: '#ffffff',
    darkSquare: '#000000',
    flipped: false
  }) as BoardState;

function mount(fen = '8/8/8/8/8/8/8/K6k w - - 0 1') {
  const errors: string[] = [];
  const hook = renderHook(() =>
    useCopyBoardImage(state(fen), (message) => errors.push(message))
  );
  return { copy: hook.current, errors, unmount: hook.unmount };
}

function stubClipboard(write: () => Promise<void>) {
  stubGlobal(
    'ClipboardItem',
    class {
      constructor(readonly items: Record<string, Blob>) {}
    }
  );
  stubProperty(navigator, 'clipboard', { write });
}

describe('copy image command', () => {
  afterEach(restoreStubs);

  test('copies the current board', async () => {
    let writes = 0;
    stubClipboard(async () => {
      writes++;
    });
    const { copy, errors, unmount } = mount();
    assert.equal(await copy(), true);
    assert.equal(writes, 1);
    assert.deepEqual(errors, []);
    unmount();
  });

  test('draws the coordinates and the frame of the board', async () => {
    const canvases: HTMLCanvasElement[] = [];
    const create = document.createElement.bind(document);
    stubProperty(document, 'createElement', (tag: string) => {
      const element = create(tag);
      if (tag === 'canvas') canvases.push(element as HTMLCanvasElement);
      return element;
    });
    stubClipboard(async () => {});
    const { copy, unmount } = mount();
    assert.equal(await copy(), true);
    const calls = canvases.flatMap(
      (canvas) => (canvas as unknown as { calls: unknown[][] }).calls
    );
    const texts = calls.filter(([name]) => name === 'fillText');
    assert.equal(
      texts
        .map(([, text]) => text)
        .sort()
        .join(''),
      '12345678abcdefgh'
    );
    assert.equal(
      calls.filter(([name]) => name === 'fillRect').length,
      4 + 1 + 64
    );
    unmount();
  });

  test('refuses an invalid position without touching the clipboard', async () => {
    let writes = 0;
    stubClipboard(async () => {
      writes++;
    });
    const { copy, errors, unmount } = mount('garbage');
    assert.equal(await copy(), false);
    assert.equal(writes, 0);
    assert.deepEqual(errors, ['Copy failed: the FEN is not a valid position']);
    unmount();
  });

  test('tells the user how to unblock the clipboard', async (t) => {
    const logged = captureConsole(t, 'error');
    stubClipboard(() =>
      Promise.reject(
        new DOMException('Write permission denied.', 'NotAllowedError')
      )
    );
    const { copy, errors, unmount } = mount();
    assert.equal(await copy(), false);
    assert.deepEqual(errors, [
      'Copy failed: the browser blocked clipboard access, click the page and try again'
    ]);
    assert.equal(logged().length, 1);
    unmount();
  });

  test('passes any other clipboard failure on once', async (t) => {
    captureConsole(t, 'error');
    stubClipboard(() => Promise.reject(new Error('disk is full')));
    const { copy, errors, unmount } = mount();
    assert.equal(await copy(), false);
    assert.deepEqual(errors, ['Copy failed: disk is full']);
    unmount();
  });
});
