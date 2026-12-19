import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN } from '@/lib/chess/fenParser';
import { directMoveAnimation } from '@/lib/engines/animation';
import type { PreviewMove } from '@/lib/engines/core/types';
import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { DragProvider } from '@/modules/editor/components/DragProvider';
import { useDragState } from '@/modules/editor/hooks/useDragState';
import { useMoveAnimation } from '@/modules/editor/hooks/useMoveAnimation';
import {
  COPIED_FEEDBACK_MS,
  useShareBoard
} from '@/modules/editor/hooks/useShareBoard';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { stubProperty } from '@tests/support/globals';

import { KINGS, track } from './editorSetup';

describe('useDragState', () => {
  const mount = () => {
    const drops: unknown[][] = [];
    const h = track(
      renderHook(() =>
        useDragState({
          handlePieceDrop: (...args) => {
            drops.push(args);
          }
        })
      )
    );
    return { h, drops };
  };
  const board: ChessDragData = {
    piece: 'K',
    pieceKey: null,
    fromRow: 7,
    fromCol: 0,
    isFromPalette: false
  };
  const palette: ChessDragData = {
    piece: 'Q',
    pieceKey: null,
    fromRow: undefined,
    fromCol: undefined,
    isFromPalette: true
  };

  test('exposes the drag provider component', () => {
    assert.equal(mount().h.current.DragProvider, DragProvider);
  });

  test('a drag released over nothing does nothing', () => {
    const { h, drops } = mount();
    h.current.onDragEnd(board, null, null);
    h.current.onDragEnd(board, '', { row: 1, col: 1 });
    assert.deepStrictEqual(drops, []);
  });

  test('a square target drops with source and target coordinates', () => {
    const { h, drops } = mount();
    h.current.onDragEnd(board, 'sq-0-3', { row: 0, col: 3 });
    h.current.onDragEnd(palette, 'sq-4-4', { row: 4, col: 4 });
    assert.deepStrictEqual(drops, [
      ['K', 7, 0, 0, 3, false],
      ['Q', undefined, undefined, 4, 4, true]
    ]);
  });

  test('targets without a numeric row are ignored', () => {
    const { h, drops } = mount();
    h.current.onDragEnd(board, 'sq', null);
    h.current.onDragEnd(board, 'sq', {});
    h.current.onDragEnd(board, 'sq', { row: '3', col: 3 });
    assert.deepStrictEqual(drops, []);
  });

  test('onDragEnd follows the latest handlers', () => {
    const first: unknown[][] = [];
    const second: unknown[][] = [];
    const h = track(
      renderHook(
        (p: { sink: unknown[][] }) =>
          useDragState({
            handlePieceDrop: (...args) => {
              p.sink.push(args);
            }
          }),
        { sink: first }
      )
    );
    h.rerender({ sink: second });
    h.current.onDragEnd(board, 'sq', { row: 1, col: 1 });
    assert.deepStrictEqual([first.length, second.length], [0, 1]);
  });
});

describe('useMoveAnimation', () => {
  const kingBoard = parseFEN(KINGS);
  const animated = (text: string): PreviewMove => ({
    text,
    board: kingBoard,
    animation: directMoveAnimation(kingBoard, [7, 0], [6, 0])!
  });

  test('starts idle', () => {
    const h = track(renderHook(() => useMoveAnimation()));
    assert.equal(h.current.animated, null);
  });

  test('show stores an animated move with an increasing id', () => {
    const h = track(renderHook(() => useMoveAnimation()));
    const first = animated('a');
    actSync(() => h.current.show(first));
    assert.deepStrictEqual(h.current.animated, { id: 1, move: first });
    const second = animated('b');
    actSync(() => h.current.show(second));
    assert.deepStrictEqual(h.current.animated, { id: 2, move: second });
  });

  test('moves without animation and empty values clear it', () => {
    const h = track(renderHook(() => useMoveAnimation()));
    actSync(() => h.current.show(animated('a')));
    actSync(() => h.current.show({ text: 'x', board: kingBoard }));
    assert.equal(h.current.animated, null);
    actSync(() => h.current.show(animated('a')));
    actSync(() => h.current.show(null));
    assert.equal(h.current.animated, null);
    actSync(() => h.current.show(animated('a')));
    actSync(() => h.current.show(undefined));
    assert.equal(h.current.animated, null);
  });

  test('finish ignores a stale id and clears the current one', () => {
    const h = track(renderHook(() => useMoveAnimation()));
    actSync(() => h.current.show(animated('a')));
    actSync(() => h.current.show(animated('b')));
    actSync(() => h.current.finish(1));
    assert.equal(h.current.animated?.id, 2);
    actSync(() => h.current.finish(2));
    assert.equal(h.current.animated, null);
  });

  test('clear removes the animation and ids keep increasing', () => {
    const h = track(renderHook(() => useMoveAnimation()));
    actSync(() => h.current.show(animated('a')));
    actSync(() => h.current.clear());
    assert.equal(h.current.animated, null);
    actSync(() => h.current.show(animated('b')));
    assert.deepStrictEqual(h.current.animated, { id: 2, move: animated('b') });
  });

  test('the callbacks are stable across renders', () => {
    const h = track(renderHook(() => useMoveAnimation()));
    const { show, clear, finish } = h.current;
    actSync(() => h.current.show(animated('a')));
    assert.deepStrictEqual(
      [h.current.show, h.current.clear, h.current.finish],
      [show, clear, finish]
    );
  });
});

describe('useShareBoard', () => {
  const clipboard = (behaviour: 'ok' | 'fail') => {
    const written: string[] = [];
    stubProperty(globalThis, 'navigator', {
      clipboard: {
        writeText: (text: string) => {
          written.push(text);
          return behaviour === 'ok'
            ? Promise.resolve()
            : Promise.reject(new Error('denied'));
        }
      }
    });
    return written;
  };

  test('builds the position URL from the origin, path and encoded FEN', () => {
    const h = track(renderHook(() => useShareBoard({ fen: KINGS })));
    assert.deepStrictEqual(h.current.payload, {
      fen: KINGS,
      positionUrl:
        'https://chessviewer.test/editor#position=8%2F8%2F8%2F8%2F8%2F8%2F8%2FK6k+w+-+-+0+1'
    });
  });

  test('hostile FEN text stays inside the encoded hash', () => {
    const fen = '"><script>alert(1)</script>#&x=1';
    const h = track(renderHook(() => useShareBoard({ fen })));
    assert.equal(
      h.current.payload.positionUrl,
      'https://chessviewer.test/editor#position=%22%3E%3Cscript%3Ealert%281%29%3C%2Fscript%3E%23%26x%3D1'
    );
  });

  test('the payload is memoised per FEN', () => {
    const h = track(
      renderHook((p: { fen: string }) => useShareBoard(p), { fen: KINGS })
    );
    const first = h.current.payload;
    h.rerender({ fen: KINGS });
    assert.equal(h.current.payload, first);
    h.rerender({ fen: STARTING_FEN });
    assert.equal(h.current.payload.fen, STARTING_FEN);
  });

  test('copyLink writes the URL and shows copied without a notification', async () => {
    const written = clipboard('ok');
    const notes: unknown[][] = [];
    const h = track(
      renderHook(() =>
        useShareBoard({ fen: KINGS, onNotify: (...a) => notes.push(a) })
      )
    );
    await actAsync(() => h.current.copyLink());
    assert.deepStrictEqual(written, [h.current.payload.positionUrl]);
    assert.deepStrictEqual(notes, []);
    assert.equal(h.current.copied, true);
  });

  test('the copied state ends exactly when the feedback time does', async (t) => {
    clipboard('ok');
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const h = track(renderHook(() => useShareBoard({ fen: KINGS })));
    await actAsync(() => h.current.copyLink());
    actSync(() => t.mock.timers.tick(COPIED_FEEDBACK_MS - 1));
    assert.equal(h.current.copied, true);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.copied, false);
  });

  test('copyLink reports an error when the clipboard rejects', async () => {
    clipboard('fail');
    const notes: unknown[][] = [];
    const h = track(
      renderHook(() =>
        useShareBoard({ fen: KINGS, onNotify: (...a) => notes.push(a) })
      )
    );
    await actAsync(() => h.current.copyLink());
    assert.deepStrictEqual(notes, [['Could not copy link', 'error']]);
    assert.equal(h.current.copied, false);
  });

  test('copyLink works without a notifier and uses the current FEN', async () => {
    const written = clipboard('ok');
    const h = track(
      renderHook((p: { fen: string }) => useShareBoard(p), { fen: KINGS })
    );
    h.rerender({ fen: STARTING_FEN });
    await actAsync(() => h.current.copyLink());
    assert.deepStrictEqual(written, [
      'https://chessviewer.test/editor#position=rnbqkbnr%2Fpppppppp%2F8%2F8%2F8%2F8%2FPPPPPPPP%2FRNBQKBNR+w+KQkq+-+0+1'
    ]);
  });
});
