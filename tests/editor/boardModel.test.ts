import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createEmptyBoard, STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN } from '@/lib/chess/fenParser';
import { hintColor, threatColor } from '@/lib/color/accent';
import { logger } from '@/lib/platform/logger';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import { useBoardRootStyle } from '@/modules/board/hooks/useBoardRootStyle';
import { useChessBoard } from '@/modules/board/hooks/useChessBoard';
import {
  EMPTY_METADATA,
  positionOf,
  removeAt,
  resolveDrop
} from '@/modules/board/interactiveBoardModel';
import { useFenValidation } from '@/modules/editor/Fen/hooks/useFenValidation';

import { actSync, renderHook } from '@tests/support/dom';
import { fakeWindow } from '@tests/support/editorEnv';

import { KINGS, KINGS_AFTER_KA2, track } from './editorSetup';

describe('interactive board model', () => {
  const snapshot = () => {
    const position = positionOf(KINGS);
    assert.notEqual(position, null);
    return position!;
  };

  test('positionOf parses a valid FEN into board and metadata', () => {
    assert.deepStrictEqual(positionOf(KINGS), {
      board: parseFEN(KINGS),
      metadata: { fenMetadata: 'w - - 0 1' }
    });
  });

  test('positionOf rejects empty and hostile input without throwing', () => {
    assert.equal(positionOf(''), null);
    assert.equal(positionOf('garbage'), null);
    assert.equal(positionOf('<script>alert(1)</script>'), null);
    assert.equal(positionOf('9/8/8/8/8/8/8/8 w - - 0 1'), null);
    assert.equal(positionOf('8/8/8/8/8/8/8/8/8 w - - 0 1'), null);
    assert.equal(positionOf('x'.repeat(5000)), null);
  });

  test('palette drop places the piece with an edit note', () => {
    const outcome = resolveDrop(
      snapshot(),
      'Q',
      [undefined, undefined],
      [0, 0],
      true
    );
    assert.notEqual(outcome, null);
    assert.equal(outcome!.position.board[0]![0], 'Q');
    assert.deepStrictEqual(outcome!.position.metadata, {
      fenMetadata: 'w - - 0 1'
    });
    assert.deepStrictEqual(outcome!.note, {
      kind: 'edit',
      text: '+ White queen a8',
      description: 'Placed white queen on a8.'
    });
    assert.equal(outcome!.preview, undefined);
  });

  test('palette drop of the piece already on the target is a no-op', () => {
    assert.equal(
      resolveDrop(snapshot(), 'K', [undefined, undefined], [7, 0], true),
      null
    );
  });

  test('dropping a board piece on its own square is a no-op', () => {
    assert.equal(resolveDrop(snapshot(), 'K', [7, 0], [7, 0], false), null);
  });

  test('a legal board move yields a played-move note and preview', () => {
    const outcome = resolveDrop(snapshot(), 'K', [7, 0], [6, 0], false);
    assert.notEqual(outcome, null);
    assert.equal(outcome!.note?.text, 'Ka2');
    assert.equal(outcome!.note?.description, 'Played Ka2');
    assert.equal(outcome!.preview?.text, 'Ka2');
    assert.equal(outcome!.preview?.fen, KINGS_AFTER_KA2);
    assert.equal(outcome!.position.board[6]![0], 'K');
    assert.equal(outcome!.position.board[7]![0], '');
    assert.equal(outcome!.position.metadata.fenMetadata, 'b - - 1 1');
  });

  test('a board drop whose source square is empty changes nothing', () => {
    assert.equal(resolveDrop(snapshot(), 'K', [3, 3], [4, 4], false), null);
  });

  test('a non-palette drop without a source places like a palette drop', () => {
    const outcome = resolveDrop(
      snapshot(),
      'q',
      [undefined, undefined],
      [3, 3],
      false
    );
    assert.equal(outcome?.position.board[3]![3], 'q');
    assert.equal(outcome?.note?.text, '+ Black queen d5');
  });

  test('removeAt clears an occupied square and describes the removal', () => {
    const outcome = removeAt(snapshot(), 7, 0);
    assert.notEqual(outcome, null);
    assert.equal(outcome!.position.board[7]![0], '');
    assert.deepStrictEqual(outcome!.note, {
      kind: 'edit',
      text: '− White king a1',
      description: 'Removed white king from a1.'
    });
  });

  test('removeAt on empty or out-of-range squares returns null', () => {
    assert.equal(removeAt(snapshot(), 0, 0), null);
    assert.equal(removeAt(snapshot(), 8, 0), null);
    assert.equal(removeAt(snapshot(), -1, 0), null);
    assert.equal(removeAt(snapshot(), 0, 9), null);
  });

  test('EMPTY_METADATA is white to move without rights', () => {
    assert.deepStrictEqual(EMPTY_METADATA, { fenMetadata: 'w - - 0 1' });
  });
});

describe('useChessBoard', () => {
  test('parses a valid FEN', () => {
    const h = track(renderHook(() => useChessBoard(KINGS)));
    assert.deepStrictEqual(h.current, { board: parseFEN(KINGS), error: null });
  });

  test('empty and whitespace FENs report an empty-FEN error', () => {
    for (const fen of ['', '   ', '\n\t']) {
      const h = track(renderHook(() => useChessBoard(fen)));
      assert.deepStrictEqual(h.current, {
        board: createEmptyBoard(),
        error: 'FEN string is empty'
      });
    }
  });

  test('a hostile FEN logs, returns an empty board and the parser message', (t) => {
    const error = t.mock.method(logger, 'error', () => {});
    const h = track(renderHook(() => useChessBoard('<script>1</script>')));
    assert.deepStrictEqual(h.current, {
      board: createEmptyBoard(),
      error: 'The board must have 8 ranks.'
    });
    assert.equal(error.mock.callCount(), 1);
    assert.equal(error.mock.calls[0]!.arguments[0], 'Failed to parse FEN:');
  });

  test('keeps the same result object until the FEN changes', () => {
    const h = track(
      renderHook((p: { fen: string }) => useChessBoard(p.fen), { fen: KINGS })
    );
    const first = h.current;
    h.rerender({ fen: KINGS });
    assert.equal(h.current, first);
    h.rerender({ fen: STARTING_FEN });
    assert.notEqual(h.current, first);
    assert.deepStrictEqual(h.current.board, parseFEN(STARTING_FEN));
  });
});

describe('useFenValidation', () => {
  const mount = (initial: string) => {
    const valid: string[] = [];
    const onValid = (fen: string) => valid.push(fen);
    const handle = track(
      renderHook((p: { fen: string }) => useFenValidation(p.fen, onValid), {
        fen: initial
      })
    );
    return { handle, valid };
  };

  test('validates after a 300ms debounce and reports the trimmed FEN', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle, valid } = mount(`  ${KINGS}  `);
    t.mock.timers.tick(299);
    assert.deepStrictEqual(handle.current, { error: null, isValid: false });
    assert.deepStrictEqual(valid, []);
    actSync(() => t.mock.timers.tick(1));
    assert.deepStrictEqual(handle.current, { error: null, isValid: true });
    assert.deepStrictEqual(valid, [KINGS]);
  });

  test('an invalid FEN sets the error and never calls back', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle, valid } = mount('9/8/8/8/8/8/8/8 w - - 0 1');
    actSync(() => t.mock.timers.tick(300));
    assert.deepStrictEqual(handle.current, {
      error: "Invalid piece character '9' in rank 1",
      isValid: false
    });
    assert.deepStrictEqual(valid, []);
  });

  test('hostile inputs are rejected with their parser messages', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle, valid } = mount('<img src=x onerror=alert(1)>');
    actSync(() => t.mock.timers.tick(300));
    assert.deepStrictEqual(handle.current, {
      error: 'Invalid FEN: expected 8 ranks, got 1',
      isValid: false
    });
    handle.rerender({ fen: 'x'.repeat(5000) });
    actSync(() => t.mock.timers.tick(300));
    assert.equal(handle.current.error, 'FFEN string is too long.');
    assert.deepStrictEqual(valid, []);
  });

  test('typing again restarts the debounce so only the last FEN is used', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle, valid } = mount(KINGS);
    t.mock.timers.tick(200);
    handle.rerender({ fen: STARTING_FEN });
    t.mock.timers.tick(200);
    assert.deepStrictEqual(valid, []);
    actSync(() => t.mock.timers.tick(100));
    assert.deepStrictEqual(valid, [STARTING_FEN]);
  });

  test('clearing the input resets state immediately', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle } = mount('9/8/8/8/8/8/8/8 w - - 0 1');
    actSync(() => t.mock.timers.tick(300));
    assert.equal(handle.current.error !== null, true);
    handle.rerender({ fen: '   ' });
    assert.deepStrictEqual(handle.current, { error: null, isValid: false });
  });

  test('a valid FEN followed by an invalid one flips isValid back', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle } = mount(KINGS);
    actSync(() => t.mock.timers.tick(300));
    assert.equal(handle.current.isValid, true);
    handle.rerender({ fen: 'bad' });
    actSync(() => t.mock.timers.tick(300));
    assert.deepStrictEqual(handle.current, {
      error: 'Invalid FEN: expected 8 ranks, got 1',
      isValid: false
    });
  });

  test('unmounting cancels a pending validation', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { handle, valid } = mount(KINGS);
    handle.unmount();
    t.mock.timers.tick(1000);
    assert.deepStrictEqual(valid, []);
  });

  test('a new onValidFen callback restarts the pending validation', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const first: string[] = [];
    const second: string[] = [];
    const h = track(
      renderHook(
        (p: { cb: (fen: string) => void }) => useFenValidation(KINGS, p.cb),
        { cb: (fen) => first.push(fen) }
      )
    );
    h.rerender({ cb: (fen) => second.push(fen) });
    actSync(() => t.mock.timers.tick(300));
    assert.deepStrictEqual(first, []);
    assert.deepStrictEqual(second, [KINGS]);
  });
});

describe('useSquarePatternSetting', () => {
  test('defaults to solid and persists a selection with a change event', () => {
    const h = track(renderHook(() => useSquarePatternSetting()));
    assert.equal(h.current[0], 'solid');
    actSync(() => h.current[1]('hatched'));
    assert.equal(h.current[0], 'hatched');
    assert.equal(localStorage.getItem('cv_square_pattern'), '"hatched"');
  });

  test('reacts to storage changes made elsewhere', () => {
    const h = track(renderHook(() => useSquarePatternSetting()));
    localStorage.setItem('cv_square_pattern', '"hatched"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('cv-square-pattern-change'));
    });
    assert.equal(h.current[0], 'hatched');
    localStorage.setItem('cv_square_pattern', '"bogus"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('storage'));
    });
    assert.equal(h.current[0], 'solid');
  });

  test('two mounted hooks stay in sync and stop listening on unmount', () => {
    const a = track(renderHook(() => useSquarePatternSetting()));
    const b = track(renderHook(() => useSquarePatternSetting()));
    actSync(() => a.current[1]('hatched'));
    assert.equal(b.current[0], 'hatched');
    b.unmount();
    const rendersAfterUnmount = b.renders;
    actSync(() => a.current[1]('solid'));
    assert.equal(b.renders, rendersAfterUnmount);
  });
});

describe('useBoardRootStyle', () => {
  const LIGHT = '#f0d9b5';
  const DARK = '#b58863';

  test('derives hint and threat colors from both squares', () => {
    const h = track(renderHook(() => useBoardRootStyle(LIGHT, DARK, false)));
    assert.deepStrictEqual(h.current, {
      '--hint-color': hintColor(LIGHT, DARK),
      '--threat-color': threatColor(LIGHT, DARK)
    });
  });

  test('hatched boards use only the light square', () => {
    const h = track(renderHook(() => useBoardRootStyle(LIGHT, DARK, true)));
    assert.deepStrictEqual(h.current, {
      '--hint-color': hintColor(LIGHT),
      '--threat-color': threatColor(LIGHT)
    });
  });

  test('is memoised until an input changes', () => {
    const h = track(
      renderHook(
        (p: { dark: string }) => useBoardRootStyle(LIGHT, p.dark, false),
        { dark: DARK }
      )
    );
    const first = h.current;
    h.rerender({ dark: DARK });
    assert.equal(h.current, first);
    h.rerender({ dark: '#000000' });
    assert.notEqual(h.current, first);
    assert.equal(
      h.current['--hint-color' as keyof typeof h.current],
      hintColor(LIGHT, '#000000')
    );
  });
});
