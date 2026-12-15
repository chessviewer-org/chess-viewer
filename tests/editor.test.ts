import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createEmptyBoard, STARTING_FEN } from '@chessviewer-org/chess-viewer';
import type { RefObject } from 'react';

import type { MoveNote } from '@/components/interactions/Analysis/tree/model';
import { restoreAnalysisTree } from '@/components/interactions/Analysis/tree/storage';
import type { BoardKeyboardApi } from '@/components/interactions/Board';
import { useBoardDrawing } from '@/components/interactions/Board/hooks/useBoardDrawing';
import { useBoardKeyboard } from '@/components/interactions/Board/hooks/useBoardKeyboard';
import { useBoardRootStyle } from '@/components/interactions/Board/hooks/useBoardRootStyle';
import { DragProvider } from '@/components/interactions/Editor/components/DragProvider';
import { readSnapshotArrows } from '@/components/interactions/Editor/hooks/snapshotArrows';
import { useAnalysisPanel } from '@/components/interactions/Editor/hooks/useAnalysisPanel';
import { useBoardTransforms } from '@/components/interactions/Editor/hooks/useBoardTransforms';
import { useDisplayedDrop } from '@/components/interactions/Editor/hooks/useDisplayedDrop';
import { useDragState } from '@/components/interactions/Editor/hooks/useDragState';
import { useEditorCommands } from '@/components/interactions/Editor/hooks/useEditorCommands';
import { useEditorSelection } from '@/components/interactions/Editor/hooks/useEditorSelection';
import { useMoveAnimation } from '@/components/interactions/Editor/hooks/useMoveAnimation';
import { usePanelCloseMotion } from '@/components/interactions/Editor/hooks/usePanelCloseMotion';
import {
  COPIED_FEEDBACK_MS,
  useShareBoard
} from '@/components/interactions/Editor/hooks/useShareBoard';
import {
  asColor,
  COLOR_OPTIONS,
  entry,
  pieceGroups,
  TABS
} from '@/components/interactions/PiecePalette/fairyPaletteModel';
import { usePaletteKeyboard } from '@/components/interactions/PiecePalette/hooks/usePaletteKeyboard';
import { directMoveAnimation } from '@/engines/animation';
import type { PreviewMove } from '@/engines/core/types';
import type { ChessDragData } from '@/shared/constants';
import type { DragApi, DragSession } from '@/shared/hooks/dragContext';
import { createGhost } from '@/shared/hooks/dragGhost';
import { useChessBoard } from '@/shared/hooks/useChessBoard';
import { useDraggable, useDroppable } from '@/shared/hooks/useDragDrop';
import { useFenValidation } from '@/shared/hooks/useFenValidation';
import { useInteractiveBoard } from '@/shared/hooks/useInteractiveBoard';
import { useSquarePatternSetting } from '@/shared/hooks/useSquarePattern';
import type { ChessBoard } from '@/shared/types';
import { hintColor, threatColor } from '@/shared/utils/color/accent';
import { parseFEN, positionContext } from '@/shared/utils/fenParser';
import {
  EMPTY_METADATA,
  positionOf,
  removeAt,
  resolveDrop
} from '@/shared/utils/interactiveBoardModel';
import { logger } from '@/shared/utils/logger';
import { translatePopeye } from '@/shared/utils/popeyeTranslation';

import { actAsync, actSync, type HookHandle, renderHook } from './support/dom';
import {
  fakeDocument,
  FakeElement,
  fakeWindow,
  fire,
  renderUnder,
  resetFakeDom
} from './support/editorEnv';
import { restoreStubs, stubGlobal, stubProperty } from './support/globals';

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';

const KINGS_AND_QUEEN = 'Q7/8/8/8/8/8/8/K6k w - - 0 1';
const KINGS_AFTER_KA2 = '8/8/8/8/8/8/K7/7k b - - 1 1';

const mounted: Pick<HookHandle<never, unknown>, 'unmount'>[] = [];
function track<T extends Pick<HookHandle<never, unknown>, 'unmount'>>(
  handle: T
): T {
  mounted.push(handle);
  return handle;
}

afterEach(() => {
  for (const handle of mounted.splice(0)) handle.unmount();
  resetFakeDom();
  restoreStubs();
});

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

describe('useInteractiveBoard', () => {
  type Fens = string[];
  const mount = (
    initial = KINGS,
    variant: 'standard' | 'fairy' = 'standard'
  ) => {
    const fens: Fens = [];
    const handle = track(
      renderHook(
        (p: { fen: string }) =>
          useInteractiveBoard(p.fen, (fen) => fens.push(fen), variant),
        { fen: initial }
      )
    );
    return { handle, fens };
  };

  test('starts from the initial FEN without reporting a change', () => {
    const { handle, fens } = mount();
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
    assert.equal(handle.current.canUndo, false);
    assert.equal(handle.current.canRedo, false);
    assert.equal(handle.current.canRestoreHistoryEdit, false);
    assert.deepStrictEqual(fens, []);
  });

  test('an invalid initial FEN yields an empty board', () => {
    const { handle } = mount('not a fen');
    assert.deepStrictEqual(handle.current.board, createEmptyBoard());
  });

  test('a palette drop commits, reports the FEN and enables undo', () => {
    const { handle, fens } = mount();
    let preview: unknown = 'unset';
    actSync(() => {
      preview = handle.current.handlePieceDrop(
        'Q',
        undefined,
        undefined,
        0,
        0,
        true
      );
    });
    assert.equal(preview, undefined);
    assert.deepStrictEqual(fens, [KINGS_AND_QUEEN]);
    assert.equal(handle.current.board[0]![0], 'Q');
    assert.equal(handle.current.canUndo, true);
    assert.equal(handle.current.canRedo, false);
  });

  test('a board move returns its preview and reports the new FEN', () => {
    const { handle, fens } = mount();
    let preview: { text: string; fen?: string } | undefined;
    actSync(() => {
      preview = handle.current.handlePieceDrop('K', 7, 0, 6, 0, false);
    });
    assert.equal(preview?.text, 'Ka2');
    assert.equal(preview?.fen, KINGS_AFTER_KA2);
    assert.deepStrictEqual(fens, [KINGS_AFTER_KA2]);
  });

  test('dropping onto the same square or same piece commits nothing', () => {
    const { handle, fens } = mount();
    actSync(() => {
      handle.current.handlePieceDrop('K', 7, 0, 7, 0, false);
      handle.current.handlePieceDrop('K', undefined, undefined, 7, 0, true);
    });
    assert.deepStrictEqual(fens, []);
    assert.equal(handle.current.canUndo, false);
  });

  test('undo and redo walk the history and report each FEN', () => {
    const { handle, fens } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() => handle.current.undo());
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
    assert.equal(handle.current.canUndo, false);
    assert.equal(handle.current.canRedo, true);
    actSync(() => handle.current.redo());
    assert.equal(handle.current.board[0]![0], 'Q');
    assert.equal(handle.current.canRedo, false);
    assert.deepStrictEqual(fens, [KINGS_AND_QUEEN, KINGS, KINGS_AND_QUEEN]);
  });

  test('undo at the root and redo at the tip do nothing', () => {
    const { handle, fens } = mount();
    actSync(() => handle.current.undo());
    actSync(() => handle.current.redo());
    assert.deepStrictEqual(fens, []);
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
  });

  test('a new edit after undo branches instead of discarding history', () => {
    const { handle } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() => handle.current.undo());
    actSync(() =>
      handle.current.handlePieceDrop('R', undefined, undefined, 0, 7, true)
    );
    assert.equal(Object.keys(handle.current.tree.nodes).length, 3);
    assert.deepStrictEqual(handle.current.tree.nodes[0]!.children, [1, 2]);
    assert.equal(handle.current.tree.current, 2);
  });

  test('handlePieceRemove removes a piece and ignores empty squares', () => {
    const { handle, fens } = mount();
    actSync(() => handle.current.handlePieceRemove(0, 0));
    assert.deepStrictEqual(fens, []);
    actSync(() => handle.current.handlePieceRemove(7, 0));
    assert.deepStrictEqual(fens, ['8/8/8/8/8/8/8/7k w - - 0 1']);
    assert.equal(handle.current.board[7]![0], '');
  });

  test('the erase tool removes a fairy piece and undo restores it', () => {
    const fairy = '8/8/8/5-B2/2*1Q5/3*2r4/8/8 b - - 7 12';
    const erased = '8/8/8/5-B2/8/3*2r4/8/8 b - - 7 12';
    const { handle, fens } = mount(fairy, 'fairy');
    actSync(() => handle.current.handlePieceRemove(4, 2));
    assert.deepStrictEqual(fens, [erased]);
    assert.equal(handle.current.board[4]![2], '');
    actSync(() => handle.current.handlePieceRemove(0, 0));
    assert.deepStrictEqual(fens, [erased]);
    actSync(() => handle.current.undo());
    assert.equal(handle.current.board[4]![2], 'wQ90');
    assert.deepStrictEqual(fens, [erased, fairy]);
  });

  test('commitPosition replaces the metadata and reports the full FEN', () => {
    const { handle, fens } = mount();
    const board: ChessBoard = parseFEN(KINGS);
    actSync(() => handle.current.commitPosition(board, 'b - - 0 1'));
    assert.deepStrictEqual(fens, ['8/8/8/8/8/8/8/K6k b - - 0 1']);
  });

  test('syncFromFen ignores the current FEN and invalid FENs', () => {
    const { handle, fens } = mount();
    actSync(() => handle.current.syncFromFen(KINGS));
    actSync(() => handle.current.syncFromFen('<b>nope</b>'));
    actSync(() => handle.current.syncFromFen(''));
    assert.deepStrictEqual(fens, []);
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
  });

  test('syncFromFen with a valid new FEN replaces an untouched root', () => {
    const { handle, fens } = mount();
    actSync(() => handle.current.syncFromFen(STARTING_FEN));
    assert.deepStrictEqual(fens, [STARTING_FEN]);
    assert.deepStrictEqual(handle.current.board, parseFEN(STARTING_FEN));
    assert.equal(handle.current.canUndo, false);
  });

  test('syncFromFen after an edit appends a node', () => {
    const { handle } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() => handle.current.syncFromFen(STARTING_FEN));
    assert.deepStrictEqual(handle.current.board, parseFEN(STARTING_FEN));
    assert.equal(handle.current.canUndo, true);
    assert.equal(handle.current.tree.nextId, 3);
  });

  test('jumpTo selects a node and reports its FEN', () => {
    const { handle, fens } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() => handle.current.jumpTo(0));
    assert.deepStrictEqual(fens, [KINGS_AND_QUEEN, KINGS]);
    assert.equal(handle.current.tree.current, 0);
  });

  test('jumping to the current node reports nothing', () => {
    const { handle, fens } = mount();
    actSync(() => handle.current.jumpTo(0));
    assert.deepStrictEqual(fens, []);
  });

  test('editHistory keeps a backup that restoreHistoryEdit brings back', () => {
    const { handle } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    const before = handle.current.tree;
    actSync(() => handle.current.editHistory({ type: 'delete', id: 1 }));
    assert.equal(handle.current.canRestoreHistoryEdit, true);
    assert.deepStrictEqual(Object.keys(handle.current.tree.nodes), ['0']);
    actSync(() => handle.current.restoreHistoryEdit());
    assert.deepStrictEqual(handle.current.tree, before);
    assert.equal(handle.current.canRestoreHistoryEdit, false);
  });

  test('a no-op history edit leaves no backup', () => {
    const { handle, fens } = mount();
    actSync(() => handle.current.editHistory({ type: 'delete', id: 99 }));
    assert.equal(handle.current.canRestoreHistoryEdit, false);
    assert.deepStrictEqual(fens, []);
  });

  test('a new commit discards the history-edit backup', () => {
    const { handle } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() => handle.current.editHistory({ type: 'delete', id: 1 }));
    actSync(() =>
      handle.current.handlePieceDrop('R', undefined, undefined, 0, 7, true)
    );
    assert.equal(handle.current.canRestoreHistoryEdit, false);
  });

  test('persists the tree on unmount under the variant key', () => {
    const { handle } = mount(KINGS, 'fairy');
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    const { tree } = handle.current;
    assert.equal(localStorage.getItem('analysis-tree-fairy'), null);
    handle.unmount();
    assert.deepStrictEqual(
      restoreAnalysisTree(
        JSON.parse(localStorage.getItem('analysis-tree-fairy')!)
      ),
      tree
    );
    assert.equal(localStorage.getItem('analysis-tree-standard'), null);
  });

  test('restores a stored tree and prefers it over the initial FEN', () => {
    const first = mount();
    actSync(() =>
      first.handle.current.handlePieceDrop(
        'Q',
        undefined,
        undefined,
        0,
        0,
        true
      )
    );
    first.handle.unmount();
    const second = mount(STARTING_FEN);
    assert.deepStrictEqual(second.handle.current.board.slice(0, 1)[0], [
      'Q',
      '',
      '',
      '',
      '',
      '',
      '',
      ''
    ]);
    assert.equal(second.handle.current.canUndo, true);
  });

  test('a corrupt stored tree falls back to the initial FEN', () => {
    localStorage.setItem('analysis-tree-standard', '{"current":"x","nodes":7}');
    const { handle } = mount();
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
    assert.equal(handle.current.canUndo, false);
  });

  test('unparseable stored JSON falls back to the initial FEN', () => {
    localStorage.setItem('analysis-tree-standard', '{broken');
    const { handle } = mount();
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
  });

  test('variants keep separate histories', () => {
    const standard = mount(KINGS, 'standard');
    actSync(() =>
      standard.handle.current.handlePieceDrop(
        'Q',
        undefined,
        undefined,
        0,
        0,
        true
      )
    );
    standard.handle.unmount();
    const fairy = mount(KINGS, 'fairy');
    assert.equal(fairy.handle.current.canUndo, false);
  });

  test('logger is not used for ordinary invalid FENs', (t) => {
    const error = t.mock.method(logger, 'error', () => {});
    mount('nonsense');
    assert.equal(error.mock.callCount(), 0);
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

describe('useBoardKeyboard', () => {
  type Drops = unknown[][];
  interface Setup {
    board?: ChessBoard;
    flipped?: boolean;
    onActivateSquare?: (row: number, col: number) => boolean;
  }
  const keyEvent = (key: string) => {
    const prevented: string[] = [];
    return {
      key,
      prevented,
      preventDefault: () => prevented.push('default'),
      stopPropagation: () => prevented.push('stop')
    };
  };
  const mount = ({
    board = parseFEN(KINGS),
    flipped = false,
    onActivateSquare
  }: Setup = {}) => {
    const drops: Drops = [];
    const removes: unknown[][] = [];
    const interactions = { count: 0 };
    const handle = track(
      renderHook(
        (p: { flipped: boolean }) =>
          useBoardKeyboard({
            board,
            flipped: p.flipped,
            onPieceDrop: (...args) => drops.push(args),
            onPieceRemove: (...args) => removes.push(args),
            ...(onActivateSquare && { onActivateSquare }),
            onInteract: () => interactions.count++
          }),
        { flipped }
      )
    );
    const press = (key: string) => {
      const event = keyEvent(key);
      actSync(() =>
        handle.current.onKeyDown(
          event as unknown as Parameters<typeof handle.current.onKeyDown>[0]
        )
      );
      return event;
    };
    return { handle, drops, removes, interactions, press };
  };

  test('an active board tool handles keyboard activation instead of picking up pieces', () => {
    const activated: number[][] = [];
    const { handle, press, drops } = mount({
      board: parseFEN(KINGS_AND_QUEEN),
      onActivateSquare: (row, col) => {
        activated.push([row, col]);
        return true;
      }
    });
    press('ArrowDown');
    press('Enter');
    press('ArrowRight');
    press(' ');
    assert.deepEqual(activated, [
      [0, 0],
      [0, 1]
    ]);
    assert.equal(handle.current.heldFrom, null);
    assert.deepEqual(drops, []);
  });

  test('starts without a cursor or active descendant', () => {
    const { handle } = mount();
    assert.equal(handle.current.cursor, null);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.activeDescendantId, undefined);
    assert.equal(handle.current.announcement, '');
  });

  test('the first arrow lands on the top-left display corner', () => {
    const { handle, press, interactions } = mount();
    const event = press('ArrowRight');
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 0 });
    assert.equal(handle.current.activeDescendantId, 'sq-0-0');
    assert.equal(handle.current.announcement, 'a8 ');
    assert.deepStrictEqual(event.prevented, ['default']);
    assert.equal(interactions.count, 1);
  });

  test('flipped boards start at the opposite corner', () => {
    const { handle, press } = mount({ flipped: true });
    press('ArrowUp');
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
    assert.equal(handle.current.announcement, 'black king, h1 ');
  });

  test('arrows are clamped at every board edge without announcing', () => {
    const { handle, press } = mount();
    press('ArrowUp');
    press('ArrowUp');
    press('ArrowLeft');
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 0 });
    assert.equal(handle.current.announcement, 'a8 ');
    for (let i = 0; i < 9; i++) press('ArrowDown');
    for (let i = 0; i < 9; i++) press('ArrowRight');
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
    assert.equal(handle.current.activeDescendantId, 'sq-7-7');
  });

  test('a clamped arrow keeps the cursor object and does not rerender', () => {
    const { handle, press } = mount();
    press('ArrowUp');
    const cursor = handle.current.cursor;
    const renders = handle.renders;
    press('ArrowUp');
    assert.equal(handle.current.cursor, cursor);
    assert.equal(handle.renders, renders);
  });

  test('flipped navigation moves in display direction', () => {
    const { handle, press } = mount({ flipped: true });
    press('ArrowUp');
    press('ArrowUp');
    press('ArrowLeft');
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
    press('ArrowDown');
    press('ArrowRight');
    assert.deepStrictEqual(handle.current.cursor, { row: 6, col: 6 });
  });

  test('announcements alternate a trailing space so repeats re-announce', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    assert.equal(handle.current.announcement, 'a8 ');
    press('ArrowDown');
    assert.equal(handle.current.announcement, 'a7');
    press('ArrowDown');
    assert.equal(handle.current.announcement, 'a6 ');
  });

  test('moving onto a piece announces its name and square', () => {
    const { handle, press } = mount();
    press('ArrowLeft');
    for (let i = 0; i < 7; i++) press('ArrowDown');
    assert.equal(handle.current.announcement.trim(), 'white king, a1');
  });

  test('Enter on an empty square explains there is nothing to pick up', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    press('Enter');
    assert.equal(handle.current.heldFrom, null);
    assert.equal(
      handle.current.announcement.trim(),
      'a8 is empty, nothing to pick up'
    );
  });

  test('Enter without a cursor only prevents default', () => {
    const { handle, press, drops, interactions } = mount();
    const event = press('Enter');
    assert.deepStrictEqual(event.prevented, ['default']);
    assert.equal(interactions.count, 1);
    assert.equal(handle.current.announcement, '');
    assert.deepStrictEqual(drops, []);
  });

  const toA1 = (press: (key: string) => unknown) => {
    press('ArrowDown');
    for (let i = 0; i < 7; i++) press('ArrowDown');
  };

  test('pick up, move and place drops the piece and clears the hold', () => {
    const { handle, press, drops } = mount();
    toA1(press);
    press('Enter');
    assert.deepStrictEqual(handle.current.heldFrom, { row: 7, col: 0 });
    assert.equal(
      handle.current.announcement.trim(),
      'white king picked up from a1. Move with arrow keys, press Enter to place, Escape to cancel.'
    );
    press('ArrowUp');
    press(' ');
    assert.deepStrictEqual(drops, [['K', 7, 0, 6, 0, false]]);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.announcement.trim(), 'white king placed on a2');
  });

  test('Spacebar also activates and unrelated keys are ignored', () => {
    const { handle, press } = mount();
    toA1(press);
    press('Spacebar');
    assert.deepStrictEqual(handle.current.heldFrom, { row: 7, col: 0 });
    const other = press('a');
    assert.deepStrictEqual(other.prevented, []);
    assert.deepStrictEqual(handle.current.heldFrom, { row: 7, col: 0 });
  });

  test('Escape cancels a held piece and stops propagation', () => {
    const { handle, press, drops } = mount();
    toA1(press);
    press('Enter');
    const event = press('Escape');
    assert.deepStrictEqual(event.prevented, ['default', 'stop']);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.announcement.trim(), 'Cancelled');
    press('Enter');
    assert.deepStrictEqual(drops, []);
  });

  test('Escape with nothing held is left for other handlers', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    const event = press('Escape');
    assert.deepStrictEqual(event.prevented, []);
    assert.equal(handle.current.announcement, 'a8 ');
  });

  test('Delete and Backspace remove the piece under the cursor', () => {
    const { handle, press, removes } = mount();
    toA1(press);
    const event = press('Delete');
    assert.deepStrictEqual(removes, [[7, 0]]);
    assert.deepStrictEqual(event.prevented, ['default']);
    assert.equal(
      handle.current.announcement.trim(),
      'white king removed from a1'
    );
    press('Backspace');
    assert.deepStrictEqual(removes, [
      [7, 0],
      [7, 0]
    ]);
  });

  test('Delete on an empty square or without a cursor removes nothing', () => {
    const { press, removes, interactions } = mount();
    const idle = press('Delete');
    assert.deepStrictEqual(idle.prevented, []);
    assert.equal(interactions.count, 0);
    press('ArrowDown');
    const empty = press('Backspace');
    assert.deepStrictEqual(empty.prevented, ['default']);
    assert.deepStrictEqual(removes, []);
  });

  test('blur clears the cursor and drops a board-held piece', () => {
    const { handle, press, drops } = mount();
    toA1(press);
    press('Enter');
    actSync(() => handle.current.onBlur());
    assert.equal(handle.current.cursor, null);
    assert.equal(handle.current.heldFrom, null);
    press('ArrowDown');
    press('Enter');
    assert.equal(
      handle.current.announcement.trim().endsWith('nothing to pick up'),
      true
    );
    assert.deepStrictEqual(drops, []);
  });

  test('a palette piece survives blur and is placed from the palette', () => {
    const { handle, press, drops } = mount();
    actSync(() => handle.current.pickUpFromPalette('Q'));
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 0 });
    assert.equal(handle.current.heldFrom, null);
    assert.equal(
      handle.current.announcement.trim(),
      'white queen selected. Move to a square with arrow keys, press Enter to place, Escape to cancel.'
    );
    actSync(() => handle.current.onBlur());
    assert.equal(handle.current.cursor, null);
    press('ArrowRight');
    press('ArrowRight');
    press('Enter');
    assert.deepStrictEqual(drops, [['Q', undefined, undefined, 0, 1, true]]);
    assert.equal(
      handle.current.announcement.trim(),
      'white queen placed on b8'
    );
  });

  test('picking from the palette keeps an existing cursor', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    press('ArrowDown');
    actSync(() => handle.current.pickUpFromPalette('r'));
    assert.deepStrictEqual(handle.current.cursor, { row: 1, col: 0 });
  });

  test('picking from the palette on a flipped board starts at h1', () => {
    const { handle } = mount({ flipped: true });
    actSync(() => handle.current.pickUpFromPalette('r'));
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
  });

  test('clearHeld drops the hold and the cursor', () => {
    const { handle, press } = mount();
    toA1(press);
    press('Enter');
    actSync(() => handle.current.clearHeld());
    assert.equal(handle.current.cursor, null);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.activeDescendantId, undefined);
  });

  test('flipping the board keeps the cursor on the same board square', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    press('ArrowRight');
    handle.rerender({ flipped: true });
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 1 });
    press('ArrowUp');
    assert.deepStrictEqual(handle.current.cursor, { row: 1, col: 1 });
  });

  test('the result is stable while inputs are unchanged', () => {
    const board = parseFEN(KINGS);
    const onPieceDrop = () => {};
    const h = track(
      renderHook(
        (p: { flipped: boolean }) =>
          useBoardKeyboard({ board, flipped: p.flipped, onPieceDrop }),
        { flipped: false }
      )
    );
    const before = h.current;
    h.rerender({ flipped: false });
    assert.equal(h.current, before);
    h.rerender({ flipped: true });
    assert.notEqual(h.current.onKeyDown, before.onKeyDown);
  });

  test('missing callbacks do not break placing or removing', () => {
    const h = track(
      renderHook(() =>
        useBoardKeyboard({ board: parseFEN(KINGS), flipped: false })
      )
    );
    const key = (k: string) =>
      actSync(() =>
        h.current.onKeyDown(
          keyEvent(k) as unknown as Parameters<typeof h.current.onKeyDown>[0]
        )
      );
    for (let i = 0; i < 8; i++) key('ArrowDown');
    key('Enter');
    key('Enter');
    key('Delete');
    assert.equal(h.current.heldFrom, null);
  });
});

describe('useBoardDrawing', () => {
  const mount = (flipped = false, withSize = true, arrowTool = false) => {
    const grid = new FakeElement();
    if (withSize) grid.rect = { left: 0, top: 0, width: 800, height: 800 };
    const ref = { current: grid } as unknown as RefObject<HTMLElement>;
    const handle = track(
      renderHook(
        (p: { flipped: boolean }) =>
          useBoardDrawing(ref, p.flipped, arrowTool ? 'arrow' : null),
        {
          flipped
        }
      )
    );
    const calls: string[] = [];
    const press = (props: Record<string, unknown>) => {
      const event = {
        button: 2,
        pointerId: 1,
        shiftKey: false,
        altKey: false,
        clientX: 150,
        clientY: 250,
        ...props,
        preventDefault: () => calls.push('default'),
        stopPropagation: () => calls.push('stop')
      };
      handle.current.handlers.onPointerDownCapture(
        event as unknown as Parameters<
          typeof handle.current.handlers.onPointerDownCapture
        >[0]
      );
    };
    const down = (props: Record<string, unknown>) =>
      actSync(() => press(props));
    const pointer = (
      type: string,
      clientX: number,
      clientY: number,
      buttons = 2
    ) =>
      actSync(() => {
        fire(fakeWindow, type, { pointerId: 1, clientX, clientY, buttons });
      });
    return { handle, press, down, pointer, calls, grid };
  };
  const listeners = () => [
    fakeWindow.listenerCount('pointermove'),
    fakeWindow.listenerCount('pointerup'),
    fakeWindow.listenerCount('pointercancel')
  ];

  test('right-drag draws a green arrow between squares', () => {
    const { handle, down, pointer, calls } = mount();
    down({});
    assert.deepStrictEqual(calls, ['default', 'stop']);
    assert.deepStrictEqual(handle.current.pending, {
      from: [2, 1],
      to: [2, 1],
      brush: 'green'
    });
    assert.deepStrictEqual(listeners(), [1, 1, 1]);
    pointer('pointermove', 650, 50);
    assert.deepStrictEqual(handle.current.pending, {
      from: [2, 1],
      to: [0, 6],
      brush: 'green'
    });
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green' }
    ]);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('modifier keys select the brush', () => {
    const expected: [Record<string, unknown>, string][] = [
      [{ button: 2 }, 'green'],
      [{ button: 2, shiftKey: true }, 'red'],
      [{ button: 2, ctrlKey: true }, 'red'],
      [{ button: 2, altKey: true }, 'blue'],
      [{ button: 2, metaKey: true }, 'blue'],
      [{ button: 2, shiftKey: true, altKey: true }, 'yellow'],
      [{ button: 2, ctrlKey: true, metaKey: true }, 'yellow'],
      [{ button: 0, shiftKey: true }, 'green'],
      [{ button: 0, altKey: true }, 'blue'],
      [{ button: 0, shiftKey: true, altKey: true }, 'blue']
    ];
    for (const [props, brush] of expected) {
      const { handle, down, pointer } = mount();
      down(props);
      assert.equal(handle.current.pending?.brush, brush);
      pointer('pointerup', 150, 250);
      assert.equal(handle.current.shapes[0]?.brush, brush);
    }
  });

  test('a circle is a shape whose ends are the same square', () => {
    const { handle, press } = mount();
    actSync(() => {
      press({});
      fire(fakeWindow, 'pointerup', {
        pointerId: 1,
        clientX: 160,
        clientY: 260
      });
    });
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [2, 1], brush: 'green' }
    ]);
    assert.equal(handle.current.pending, null);
  });

  test('drawing the same shape with the same brush erases it', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({});
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, []);
  });

  test('the same squares with a new brush replace the shape', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({ shiftKey: true });
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'red' }
    ]);
  });

  test('different shapes accumulate in drawing order', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({ clientX: 50, clientY: 50 });
    pointer('pointerup', 50, 750);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green' },
      { from: [0, 0], to: [7, 0], brush: 'green' }
    ]);
  });

  test('flipped boards map pixels to mirrored squares', () => {
    const { handle, down, pointer } = mount(true);
    down({});
    assert.deepStrictEqual(handle.current.pending?.from, [5, 6]);
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [5, 6], to: [7, 1], brush: 'green' }
    ]);
  });

  test('releasing outside the board discards the drawing', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 900, 50);
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('moving outside hides the preview until the pointer returns', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointermove', 650, 50);
    pointer('pointermove', -10, 50);
    const outside = handle.current.pending;
    assert.equal(outside, null);
    pointer('pointermove', 650, 50);
    assert.deepStrictEqual(handle.current.pending?.to, [0, 6]);
  });

  test('cancel ends the gesture and removes every listener', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointercancel', 160, 260);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('losing the pressed button or window focus lets the next gesture start', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointermove', 650, 50, 0);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
    down({});
    assert.ok(handle.current.pending);
    actSync(() => fire(fakeWindow, 'blur'));
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
    down({});
    pointer('pointerup', 650, 50);
    assert.equal(handle.current.shapes.length, 1);
  });

  test('primary drags in Arrow mode accumulate and share toggling with right drags', () => {
    const { handle, down, pointer } = mount(false, true, true);
    down({ button: 0 });
    pointer('pointermove', 650, 50, 1);
    assert.deepStrictEqual(handle.current.pending?.to, [0, 6]);
    pointer('pointerup', 650, 50, 0);
    down({ button: 0, clientX: 50 });
    pointer('pointerup', 650, 150, 0);
    assert.equal(handle.current.shapes.length, 2);
    down({});
    pointer('pointerup', 650, 50, 0);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 0], to: [1, 6], brush: 'green', pinned: true }
    ]);
    actSync(() => handle.current.clear());
    assert.equal(handle.current.shapes.length, 1);
  });

  test('pressing outside the board starts nothing', () => {
    const { handle, down, calls } = mount();
    down({ clientX: 801 });
    down({ clientY: -1 });
    assert.deepStrictEqual(calls, []);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('an unsized or missing grid starts nothing', () => {
    const unsized = mount(false, false);
    unsized.down({});
    assert.equal(unsized.handle.current.pending, null);
    const missing = track(
      renderHook(() => useBoardDrawing({ current: null }, false))
    );
    actSync(() =>
      missing.current.handlers.onPointerDownCapture({
        button: 2,
        shiftKey: false,
        altKey: false,
        clientX: 1,
        clientY: 1,
        preventDefault: () => {},
        stopPropagation: () => {}
      } as unknown as Parameters<
        typeof missing.current.handlers.onPointerDownCapture
      >[0])
    );
    assert.equal(missing.current.pending, null);
  });

  test('a plain left click clears all shapes', () => {
    const { handle, down, pointer, calls } = mount();
    down({});
    pointer('pointerup', 650, 50);
    calls.length = 0;
    down({ button: 0 });
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.deepStrictEqual(calls, []);
    assert.equal(handle.current.pending, null);
  });

  test('clearing an empty board keeps the same array', () => {
    const { handle, down } = mount();
    const before = handle.current.shapes;
    down({ button: 0 });
    assert.equal(handle.current.shapes, before);
  });

  test('a middle click neither clears nor draws', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({ button: 1 });
    assert.equal(handle.current.shapes.length, 1);
    assert.equal(handle.current.pending, null);
  });

  test('clear removes shapes on demand', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    actSync(() => handle.current.clear());
    assert.deepStrictEqual(handle.current.shapes, []);
  });

  test('the context menu is suppressed', () => {
    const { handle } = mount();
    const calls: string[] = [];
    handle.current.handlers.onContextMenu({
      preventDefault: () => calls.push('default')
    });
    assert.deepStrictEqual(calls, ['default']);
  });

  test('unmounting mid-gesture removes window listeners', () => {
    const { handle, down } = mount();
    down({});
    assert.deepStrictEqual(listeners(), [1, 1, 1]);
    handle.unmount();
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('the highlight tool toggles a square and keeps the others', () => {
    const { handle } = mount();
    actSync(() => handle.current.markSquare([3, 3]));
    assert.deepStrictEqual(handle.current.highlights, [
      { square: [3, 3], brush: 'yellow' }
    ]);
    actSync(() => handle.current.markSquare([4, 4]));
    assert.deepStrictEqual(handle.current.highlights, [
      { square: [3, 3], brush: 'yellow' },
      { square: [4, 4], brush: 'yellow' }
    ]);
    actSync(() => handle.current.markSquare([3, 3]));
    assert.deepStrictEqual(handle.current.highlights, [
      { square: [4, 4], brush: 'yellow' }
    ]);
  });

  test('the arrow tool anchors the first click and draws on the second', () => {
    const { handle } = mount();
    actSync(() => handle.current.markArrow([2, 1]));
    assert.deepStrictEqual(handle.current.anchor, {
      from: [2, 1],
      to: [2, 1],
      brush: 'green'
    });
    assert.deepStrictEqual(handle.current.shapes, []);
    actSync(() => handle.current.markArrow([0, 6]));
    assert.equal(handle.current.anchor, null);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green', pinned: true }
    ]);
  });

  test('repeating an arrow removes it and a same-square click draws nothing', () => {
    const { handle } = mount();
    actSync(() => handle.current.markArrow([2, 1]));
    actSync(() => handle.current.markArrow([0, 6]));
    actSync(() => handle.current.markArrow([2, 1]));
    actSync(() => handle.current.markArrow([0, 6]));
    assert.deepStrictEqual(handle.current.shapes, []);
    actSync(() => handle.current.markArrow([3, 3]));
    actSync(() => handle.current.markArrow([3, 3]));
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.equal(handle.current.anchor, null);
  });

  test('cancelArrow drops the pending anchor and keeps drawn arrows', () => {
    const { handle } = mount();
    actSync(() => handle.current.markArrow([2, 1]));
    actSync(() => handle.current.markArrow([0, 6]));
    actSync(() => handle.current.markArrow([4, 4]));
    actSync(() => handle.current.cancelArrow());
    assert.equal(handle.current.anchor, null);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green', pinned: true }
    ]);
  });

  test('clearMarks removes drawn arrows, highlights and the pending anchor', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    actSync(() => handle.current.markSquare([1, 1]));
    actSync(() => handle.current.markArrow([2, 2]));
    actSync(() => handle.current.markArrow([0, 6]));
    actSync(() => handle.current.markArrow([4, 4]));
    actSync(() => handle.current.clearMarks());
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.deepStrictEqual(handle.current.highlights, []);
    assert.equal(handle.current.anchor, null);
  });
});

describe('createGhost', () => {
  test('builds a fixed, inert, centred drag image', () => {
    const { ghost, half } = createGhost('/p/K.svg', 60, 100, 50);
    const fake = ghost as unknown as FakeElement;
    assert.equal(half, 30);
    assert.equal(fake.attributes.get('aria-hidden'), 'true');
    assert.equal(
      fake.style.cssText,
      'position:fixed;top:0;left:0;width:60px;height:60px;pointer-events:none;z-index:9999;will-change:transform;contain:strict;transform:translate3d(70px,20px,0)'
    );
    const img = fake.children[0]!;
    assert.equal(fake.children.length, 1);
    assert.equal(img.src, '/p/K.svg');
    assert.equal(img.draggable, false);
    assert.equal(
      img.style.cssText,
      'width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-select:none'
    );
  });
});

describe('useDraggable and useDroppable', () => {
  const DATA: ChessDragData = {
    piece: 'K',
    pieceKey: null,
    fromRow: 7,
    fromCol: 0,
    isFromPalette: false
  };
  const makeApi = () => {
    const state = {
      started: [] as DragSession[],
      active: null as ChessDragData | null,
      inProgress: false,
      listeners: new Set<() => void>(),
      registered: [] as unknown[][],
      unregistered: [] as string[]
    };
    const api: DragApi = {
      startDrag: (session) => state.started.push(session),
      isDragging: () => state.inProgress,
      getActive: () => state.active,
      subscribe: (listener) => {
        state.listeners.add(listener);
        return () => state.listeners.delete(listener);
      },
      registerDropTarget: (...args) => state.registered.push(args),
      unregisterDropTarget: (id) => state.unregistered.push(id)
    };
    return { api, state };
  };
  const mount = (options: Partial<Parameters<typeof useDraggable>[0]> = {}) => {
    const { api, state } = makeApi();
    const el = new FakeElement();
    el.rect = { left: 0, top: 0, width: 60, height: 40 };
    const handle = renderUnder(api, () =>
      useDraggable({ data: DATA, imageSrc: '/p/K.svg', ...options })
    );
    mounted.push(handle);
    const down = (props: Record<string, unknown> = {}) =>
      handle.current.onPointerDown({
        isPrimary: true,
        button: 0,
        pointerType: 'mouse',
        pointerId: 7,
        clientX: 100,
        clientY: 100,
        currentTarget: el,
        ...props
      } as unknown as Parameters<typeof handle.current.onPointerDown>[0]);
    const move = (x: number, y: number, pointerId = 7) =>
      fire(el, 'pointermove', { clientX: x, clientY: y, pointerId });
    return { handle, el, state, down, move };
  };

  test('a mouse drag starts after passing the threshold', () => {
    const { el, state, down, move } = mount();
    down();
    assert.equal(el.hasPointerCapture(7), true);
    move(102, 102);
    assert.equal(state.started.length, 0);
    const event = move(110, 100);
    assert.equal(event.defaultPrevented, true);
    assert.equal(state.started.length, 1);
    const [session] = state.started;
    assert.equal(session!.dragData, DATA);
    assert.equal(session!.halfSize, 30);
    assert.equal(session!.pointerId, 7);
    assert.equal(
      (session!.ghost as unknown as FakeElement).style.cssText.endsWith(
        'transform:translate3d(80px,70px,0)'
      ),
      true
    );
    assert.equal(el.hasPointerCapture(7), false);
    move(200, 200);
    assert.equal(state.started.length, 1);
  });

  test('moves from another pointer are ignored', () => {
    const { state, down, move } = mount();
    down();
    move(300, 300, 8);
    assert.equal(state.started.length, 0);
  });

  test('releasing or cancelling before the threshold ends tracking', () => {
    for (const type of ['pointerup', 'pointercancel']) {
      const { el, state, down, move } = mount();
      down();
      fire(el, type);
      assert.equal(el.hasPointerCapture(7), false);
      move(300, 300);
      assert.equal(state.started.length, 0);
    }
  });

  test('guards reject disabled, imageless, secondary and busy drags', () => {
    const cases: [Parameters<typeof mount>[0], Record<string, unknown>][] = [
      [{ disabled: true }, {}],
      [{ imageSrc: null }, {}],
      [{}, { isPrimary: false }],
      [{}, { button: 2 }]
    ];
    for (const [options, props] of cases) {
      const { el, state, down, move } = mount(options);
      down(props);
      move(300, 300);
      assert.equal(el.captured.size, 0);
      assert.equal(state.started.length, 0);
    }
    const busy = mount();
    busy.state.inProgress = true;
    busy.down();
    busy.move(300, 300);
    assert.equal(busy.el.captured.size, 0);
    assert.equal(busy.state.started.length, 0);
  });

  test('touch drags need a hold and scale the ghost', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { state, down } = mount();
    down({ pointerType: 'touch' });
    t.mock.timers.tick(199);
    assert.equal(state.started.length, 0);
    t.mock.timers.tick(1);
    assert.equal(state.started.length, 1);
    assert.equal(state.started[0]!.halfSize, 42);
    assert.equal(
      (
        state.started[0]!.ghost as unknown as FakeElement
      ).style.cssText.endsWith('transform:translate3d(58px,58px,0)'),
      true
    );
  });

  test('touch movement past the threshold before the hold cancels it', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { el, state, down, move } = mount();
    down({ pointerType: 'touch' });
    const event = move(100, 111);
    assert.equal(event.defaultPrevented, false);
    assert.equal(el.captured.size, 0);
    t.mock.timers.tick(500);
    assert.equal(state.started.length, 0);
  });

  test('small touch jitter does not cancel the hold', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { state, down, move } = mount();
    down({ pointerType: 'touch' });
    move(103, 103);
    t.mock.timers.tick(200);
    assert.equal(state.started.length, 1);
  });

  test('lifting a finger before the hold clears the timer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { el, state, down } = mount();
    down({ pointerType: 'touch' });
    fire(el, 'pointerup');
    t.mock.timers.tick(500);
    assert.equal(state.started.length, 0);
  });

  test('the latest drag data is used when the drag begins', () => {
    const { api, state } = makeApi();
    const el = new FakeElement();
    el.rect = { left: 0, top: 0, width: 60, height: 40 };
    let data: ChessDragData = DATA;
    const handle = renderUnder(api, () =>
      useDraggable({ data, imageSrc: '/q.svg' })
    );
    mounted.push(handle);
    data = { ...DATA, piece: 'Q' };
    handle.rerender(api);
    handle.current.onPointerDown({
      isPrimary: true,
      button: 0,
      pointerType: 'mouse',
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      currentTarget: el
    } as unknown as Parameters<typeof handle.current.onPointerDown>[0]);
    fire(el, 'pointermove', { clientX: 20, clientY: 0, pointerId: 1 });
    assert.equal(state.started[0]!.dragData.piece, 'Q');
  });

  test('isDragging follows the active drag through the subscription', () => {
    const { handle, state } = mount();
    assert.equal(handle.current.isDragging, false);
    state.active = { ...DATA };
    actSync(() => state.listeners.forEach((listener) => listener()));
    assert.equal(handle.current.isDragging, true);
    state.active = { ...DATA, fromCol: 1 };
    actSync(() => state.listeners.forEach((listener) => listener()));
    assert.equal(handle.current.isDragging, false);
    state.active = { ...DATA, isFromPalette: true };
    actSync(() => state.listeners.forEach((listener) => listener()));
    assert.equal(handle.current.isDragging, false);
  });

  test('unmounting unsubscribes from drag changes', () => {
    const { handle, state } = mount();
    assert.equal(state.listeners.size, 1);
    void handle.unmount();
    assert.equal(state.listeners.size, 0);
  });

  test('touchRef blocks scrolling only while a drag is in progress', () => {
    const { handle, state } = mount();
    const first = new FakeElement();
    handle.current.touchRef(first as unknown as HTMLElement);
    assert.equal(fire(first, 'touchmove').defaultPrevented, false);
    state.inProgress = true;
    assert.equal(fire(first, 'touchmove').defaultPrevented, true);
    const second = new FakeElement();
    handle.current.touchRef(second as unknown as HTMLElement);
    assert.equal(fire(first, 'touchmove').defaultPrevented, false);
    assert.equal(fire(second, 'touchmove').defaultPrevented, true);
    handle.current.touchRef(null);
    assert.equal(fire(second, 'touchmove').defaultPrevented, false);
  });

  const mountDroppable = (id: string, data: Record<string, unknown>) => {
    const { api, state } = makeApi();
    const handle = renderUnder(api, () => useDroppable({ id, data }));
    mounted.push(handle);
    return { api, state, handle };
  };

  test('droppable registers on attach and unregisters on detach', () => {
    const { state, handle } = mountDroppable('sq-1', { row: 1, col: 2 });
    const el = new FakeElement();
    handle.current(el as unknown as HTMLElement);
    assert.deepStrictEqual(state.registered, [
      ['sq-1', el, { row: 1, col: 2 }]
    ]);
    handle.current(null);
    assert.deepStrictEqual(state.unregistered, ['sq-1']);
  });

  test('the droppable ref is stable per id and reads the latest data', () => {
    const { state, handle } = mountDroppable('sq-1', { row: 1, col: 2 });
    const ref = handle.current;
    const next = makeApi();
    handle.rerender(next.api);
    assert.equal(handle.current, ref);
    const el = new FakeElement();
    ref(el as unknown as HTMLElement);
    assert.deepStrictEqual(state.registered, []);
    assert.deepStrictEqual(next.state.registered, [
      ['sq-1', el, { row: 1, col: 2 }]
    ]);
  });
});

describe('readSnapshotArrows', () => {
  const arrow = (overrides: Record<string, unknown> = {}) => ({
    from: [6, 4],
    to: [4, 4],
    rank: 0,
    tone: 'hint',
    ...overrides
  });
  const place = (
    variant: 'standard' | 'fairy',
    dataset: string | undefined,
    mode = variant
  ) => {
    const el = new FakeElement();
    if (dataset !== undefined) el.dataset['snapshotArrows'] = dataset;
    fakeDocument.selectors.set(
      `#root [data-palette-mode="${mode}"][data-snapshot-arrows]`,
      el
    );
  };

  test('returns the stored arrows when the FEN matches', () => {
    const arrows = [arrow(), arrow({ tone: 'threat', rank: 3 })];
    place('standard', JSON.stringify({ fen: KINGS, arrows }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), arrows);
  });

  test('returns nothing without an element, data or a FEN match', () => {
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    place('standard', undefined);
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    place('standard', '');
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    place('standard', JSON.stringify({ fen: STARTING_FEN, arrows: [arrow()] }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
  });

  test('only the matching variant is read', () => {
    place('fairy', JSON.stringify({ fen: KINGS, arrows: [arrow()] }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    assert.deepStrictEqual(readSnapshotArrows('fairy', KINGS), [arrow()]);
  });

  test('hostile payloads yield no arrows', () => {
    for (const payload of [
      '{broken',
      'null',
      '42',
      '"text"',
      '[]',
      JSON.stringify({ fen: KINGS }),
      JSON.stringify({ fen: KINGS, arrows: 'x' }),
      JSON.stringify({ fen: KINGS, arrows: { length: 1 } })
    ]) {
      place('standard', payload);
      assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    }
  });

  test('malformed arrows are filtered individually', () => {
    const good = arrow();
    const bad = [
      null,
      7,
      arrow({ from: [8, 0] }),
      arrow({ from: [-1, 0] }),
      arrow({ to: [0, 8] }),
      arrow({ from: [1.5, 2] }),
      arrow({ from: [1, 2, 3] }),
      arrow({ to: 'e4' }),
      arrow({ to: undefined }),
      arrow({ rank: -1 }),
      arrow({ rank: 0.5 }),
      arrow({ rank: '1' }),
      arrow({ tone: 'danger' }),
      arrow({ tone: undefined }),
      arrow({ from: ['1', '2'] })
    ];
    place(
      'standard',
      JSON.stringify({ fen: KINGS, arrows: [bad[0], good, ...bad.slice(1)] })
    );
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), [good]);
  });

  test('board edge coordinates 0 and 7 are accepted', () => {
    const edge = arrow({ from: [0, 0], to: [7, 7] });
    place('standard', JSON.stringify({ fen: KINGS, arrows: [edge] }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), [edge]);
  });
});

describe('Board Tools position edits', () => {
  const metadata = 'b - - 7 12';
  const original = `8/8/8/8/8/3Q4/8/8 ${metadata}`;

  const mount = (initialFen = original) => {
    const positions: string[] = [];
    const h = track(
      renderHook(() => {
        const history = useInteractiveBoard(
          initialFen,
          (fen) => positions.push(fen),
          'standard'
        );
        const transforms = useBoardTransforms({
          editor: { board: history.board, history },
          fen: positions.at(-1) ?? initialFen,
          clearSelection: () => {}
        });
        return { history, transforms };
      })
    );
    return { h, positions };
  };

  const cases = [
    ['mirror files', (t) => t.mirror('left-right'), '8/8/8/8/8/4Q3/8/8'],
    ['mirror ranks', (t) => t.mirror('up-down'), '8/8/3Q4/8/8/8/8/8'],
    ['mirror a8–h1', (t) => t.mirror('a8-h1'), '8/8/8/5Q2/8/8/8/8'],
    ['mirror a1–h8', (t) => t.mirror('a1-h8'), '8/8/8/8/2Q5/8/8/8'],
    ['rotate left', (t) => t.rotate('left'), '8/8/8/8/5Q2/8/8/8'],
    ['rotate half turn', (t) => t.rotate('half'), '8/8/4Q3/8/8/8/8/8'],
    ['rotate right', (t) => t.rotate('right'), '8/8/8/2Q5/8/8/8/8'],
    ['shift left', (t) => t.shift('left'), '8/8/8/8/8/2Q5/8/8'],
    ['shift right', (t) => t.shift('right'), '8/8/8/8/8/4Q3/8/8'],
    ['shift up', (t) => t.shift('up'), '8/8/8/8/3Q4/8/8/8'],
    ['shift down', (t) => t.shift('down'), '8/8/8/8/8/8/3Q4/8'],
    ['shift up-left', (t) => t.shift('up-left'), '8/8/8/8/2Q5/8/8/8'],
    ['shift up-right', (t) => t.shift('up-right'), '8/8/8/8/4Q3/8/8/8'],
    ['shift down-left', (t) => t.shift('down-left'), '8/8/8/8/8/8/2Q5/8'],
    ['shift down-right', (t) => t.shift('down-right'), '8/8/8/8/8/8/4Q3/8'],
    ['swap colours', (t) => t.swap(), '8/8/8/8/8/3q4/8/8']
  ] satisfies readonly [
    string,
    (transforms: ReturnType<typeof useBoardTransforms>) => void,
    string
  ][];

  for (const [label, run, placement] of cases) {
    test(`${label} updates the position without advancing the turn and can be undone`, () => {
      const { h, positions } = mount();
      actSync(() => run(h.current.transforms));
      assert.deepStrictEqual(positions, [`${placement} ${metadata}`]);
      assert.equal(h.current.history.canUndo, true);
      actSync(() => h.current.history.undo());
      assert.equal(positions.at(-1), original);
      assert.equal(h.current.history.canRedo, true);
      actSync(() => h.current.history.redo());
      assert.equal(positions.at(-1), `${placement} ${metadata}`);
    });
  }

  test('reverse colours reflects ranks, swaps colours, changes the side to move and can be undone', () => {
    const { h, positions } = mount();
    actSync(() => h.current.transforms.reverse());
    assert.deepStrictEqual(positions, ['8/8/3q4/8/8/8/8/8 w - - 7 12']);
    actSync(() => h.current.history.undo());
    assert.equal(positions.at(-1), original);
  });

  test('reverse colours leaves a colour-symmetric position and its rights untouched', () => {
    const { h, positions } = mount(STARTING_FEN);
    actSync(() => h.current.transforms.reverse());
    assert.deepStrictEqual(positions, []);
    assert.equal(h.current.history.canUndo, false);
  });

  test('a blocked shift preserves castling rights and creates no undo entry', () => {
    const { h, positions } = mount(STARTING_FEN);
    actSync(() => h.current.transforms.shift('up'));
    assert.deepStrictEqual(positions, []);
    assert.equal(h.current.history.canUndo, false);
  });

  test('a transform that leaves the position unchanged creates no undo entry', () => {
    const { h, positions } = mount('8/8/8/8/8/8/8/8 w - - 0 1');
    actSync(() => h.current.transforms.mirror('left-right'));
    actSync(() => h.current.transforms.swap());
    assert.deepStrictEqual(positions, []);
    assert.equal(h.current.history.canUndo, false);
  });
});

describe('Board Tools fairy position edits', () => {
  const metadata = 'b - - 7 12';
  const original = `8/8/8/5-B2/2*1Q5/3*2r4/8/8 ${metadata}`;

  const mount = (initialFen = original) => {
    const positions: string[] = [];
    const state = { cleared: 0 };
    const h = track(
      renderHook(() => {
        const history = useInteractiveBoard(
          initialFen,
          (fen) => positions.push(fen),
          'fairy'
        );
        const transforms = useBoardTransforms({
          editor: { board: history.board, history },
          fen: positions.at(-1) ?? initialFen,
          clearSelection: () => {
            state.cleared++;
          }
        });
        return { history, transforms };
      })
    );
    return { h, positions, state };
  };

  const cases = [
    [
      'mirror files',
      (t) => t.mirror('left-right'),
      '8/8/8/2-B5/5*1Q2/4*2r3/8/8'
    ],
    ['mirror ranks', (t) => t.mirror('up-down'), '8/8/3*2r4/2*1Q5/5-B2/8/8/8'],
    ['mirror a8–h1', (t) => t.mirror('a8-h1'), '8/8/4*1Q3/5*2r2/8/3-B4/8/8'],
    ['mirror a1–h8', (t) => t.mirror('a1-h8'), '8/8/4-B3/8/2*2r5/3*1Q4/8/8'],
    ['rotate left', (t) => t.rotate('left'), '8/8/3-B4/8/5*2r2/4*1Q3/8/8'],
    ['rotate half turn', (t) => t.rotate('half'), '8/8/4*2r3/5*1Q2/2-B5/8/8/8'],
    ['rotate right', (t) => t.rotate('right'), '8/8/3*1Q4/2*2r5/8/4-B3/8/8'],
    ['shift left', (t) => t.shift('left'), '8/8/8/4-B3/1*1Q6/2*2r5/8/8'],
    ['shift right', (t) => t.shift('right'), '8/8/8/6-B1/3*1Q4/4*2r3/8/8'],
    ['shift up', (t) => t.shift('up'), '8/8/5-B2/2*1Q5/3*2r4/8/8/8'],
    ['shift down', (t) => t.shift('down'), '8/8/8/8/5-B2/2*1Q5/3*2r4/8'],
    ['shift up-left', (t) => t.shift('up-left'), '8/8/4-B3/1*1Q6/2*2r5/8/8/8'],
    [
      'shift up-right',
      (t) => t.shift('up-right'),
      '8/8/6-B1/3*1Q4/4*2r3/8/8/8'
    ],
    [
      'shift down-left',
      (t) => t.shift('down-left'),
      '8/8/8/8/4-B3/1*1Q6/2*2r5/8'
    ],
    [
      'shift down-right',
      (t) => t.shift('down-right'),
      '8/8/8/8/6-B1/3*1Q4/4*2r3/8'
    ],
    ['swap colours', (t) => t.swap(), '8/8/8/5-B2/2*1q5/3*2R4/8/8']
  ] satisfies readonly [
    string,
    (transforms: ReturnType<typeof useBoardTransforms>) => void,
    string
  ][];

  for (const [label, run, placement] of cases) {
    test(`${label} updates the fairy position without advancing the turn and can be undone`, () => {
      const { h, positions, state } = mount();
      actSync(() => run(h.current.transforms));
      assert.deepStrictEqual(positions, [`${placement} ${metadata}`]);
      assert.equal(state.cleared, 1);
      assert.equal(h.current.history.canUndo, true);
      actSync(() => h.current.history.undo());
      assert.equal(positions.at(-1), original);
      assert.equal(h.current.history.canRedo, true);
      actSync(() => h.current.history.redo());
      assert.equal(positions.at(-1), `${placement} ${metadata}`);
    });
  }

  test('reverse colours keeps neutral and rotated fairy pieces and changes the side to move', () => {
    const { h, positions, state } = mount();
    actSync(() => h.current.transforms.reverse());
    assert.deepStrictEqual(positions, [
      '8/8/3*2R4/2*1q5/5-B2/8/8/8 w - - 7 12'
    ]);
    assert.equal(state.cleared, 1);
    actSync(() => h.current.history.undo());
    assert.equal(positions.at(-1), original);
  });

  test('a blocked shift in the fairy editor is a no-op and keeps the selection', () => {
    const { h, positions, state } = mount(`*1Q7/8/8/8/8/8/8/8 ${metadata}`);
    actSync(() => h.current.transforms.shift('left'));
    actSync(() => h.current.transforms.shift('up'));
    actSync(() => h.current.transforms.shift('up-right'));
    assert.deepStrictEqual(positions, []);
    assert.equal(state.cleared, 0);
    assert.equal(h.current.history.canUndo, false);
  });

  test('mirror moves named pieces and diagram symbols while preserving Popeye problem text', () => {
    const original = translatePopeye(
      'BeginProblem\nStipulation h#2\nCondition Imitator e4\nPieces White Royal Kd4\nPieces Neutral Qd3\nRemark ChessViewerSymbols d2=nB90\nTwin Move d4 e4\nEndProblem',
      'de'
    );
    const { h, positions } = mount(original);
    const board = parseFEN(original);
    const context = positionContext(original);
    assert.equal(context.language, 'de');
    actSync(() => h.current.transforms.mirror('a8-h1'));
    const reflected = positions.at(-1)!;
    assert.deepEqual(positionContext(reflected), context);
    const next = parseFEN(reflected);
    assert.equal(next[3]![4], board[4]![3]);
    assert.equal(next[3]![5], board[5]![3]);
    assert.equal(next[3]![6], 'nB90');
    assert.equal(next[4]![3], '');
    actSync(() => h.current.history.undo());
    assert.deepEqual(parseFEN(positions.at(-1)!), board);
    assert.deepEqual(positionContext(positions.at(-1)!), context);
  });

  test('a transform that leaves the fairy position unchanged creates no undo entry', () => {
    const { h, positions, state } = mount(`8/8/8/8/8/8/8/8 ${metadata}`);
    actSync(() => h.current.transforms.mirror('left-right'));
    actSync(() => h.current.transforms.swap());
    assert.deepStrictEqual(positions, []);
    assert.equal(state.cleared, 0);
    assert.equal(h.current.history.canUndo, false);
  });
});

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

describe('useEditorSelection', () => {
  const mount = (fen = KINGS) => {
    const calls: string[] = [];
    const h = track(
      renderHook((p: { fen: string }) => useEditorSelection(p.fen), { fen })
    );
    const api: BoardKeyboardApi = {
      clearHeld: () => calls.push('clearHeld'),
      pickUpFromPalette: (piece) => calls.push(`pick ${piece}`),
      clearMarks: () => calls.push('clearMarks'),
      focus: () => calls.push('focus')
    };
    return { h, api, calls };
  };

  test('starts with nothing selected', () => {
    const { h } = mount();
    assert.equal(h.current.selection, null);
    assert.equal(h.current.selectedSquare, null);
    assert.equal(h.current.selectedPalettePiece, null);
  });

  test('togglePalettePiece selects, switches and deselects', () => {
    const { h } = mount();
    actSync(() => h.current.togglePalettePiece('Q'));
    assert.deepStrictEqual(h.current.selection, {
      source: 'palette',
      piece: 'Q'
    });
    assert.equal(h.current.selectedPalettePiece, 'Q');
    actSync(() => h.current.togglePalettePiece('R'));
    assert.equal(h.current.selectedPalettePiece, 'R');
    actSync(() => h.current.togglePalettePiece('R'));
    assert.equal(h.current.selection, null);
  });

  test('a tool is exclusive with a palette piece and toggles off', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.togglePalettePiece('Q'));
    actSync(() => h.current.toggleTool('erase'));
    assert.equal(h.current.tool, 'erase');
    assert.equal(h.current.selectedPalettePiece, null);
    actSync(() => h.current.toggleTool('arrow'));
    assert.equal(h.current.tool, 'arrow');
    actSync(() => h.current.toggleTool('arrow'));
    assert.equal(h.current.tool, null);
    actSync(() => h.current.toggleTool('highlight'));
    actSync(() => h.current.togglePalettePiece('R'));
    assert.equal(h.current.tool, null);
    assert.equal(h.current.selectedPalettePiece, 'R');
    actSync(() => h.current.toggleTool('highlight'));
    actSync(() => h.current.pickFromPalette('N'));
    assert.equal(h.current.tool, null);
    assert.deepStrictEqual(calls.slice(-1), ['pick N']);
  });

  test('clearTool ends a tool but clearSelection keeps it', () => {
    const { h } = mount();
    actSync(() => h.current.toggleTool('highlight'));
    actSync(() => h.current.clearSelection());
    assert.equal(h.current.tool, 'highlight');
    actSync(() => h.current.clearTool());
    assert.equal(h.current.tool, null);
  });

  test('clearMarks asks the board and does nothing before it registers', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.clearMarks());
    assert.deepStrictEqual(calls, []);
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.clearMarks());
    assert.deepStrictEqual(calls, ['clearMarks']);
  });

  test('toggling a palette piece releases a keyboard-held piece', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.togglePalettePiece('Q'));
    assert.deepStrictEqual(calls, ['clearHeld']);
  });

  test('pickFromPalette clears the pointer selection and hands over', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.togglePalettePiece('Q'));
    calls.length = 0;
    actSync(() => h.current.pickFromPalette('R'));
    assert.equal(h.current.selection, null);
    assert.deepStrictEqual(calls, ['pick R']);
  });

  test('clearSelection clears both pointer and keyboard state', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.setSelection({ source: 'board', square: [7, 0] }));
    assert.deepStrictEqual(h.current.selectedSquare, [7, 0]);
    actSync(() => h.current.clearSelection());
    assert.equal(h.current.selection, null);
    assert.deepStrictEqual(calls, ['clearHeld']);
  });

  test('clearPointerSelection leaves the keyboard hold alone', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.togglePalettePiece('Q'));
    calls.length = 0;
    actSync(() => h.current.clearPointerSelection());
    assert.equal(h.current.selection, null);
    assert.deepStrictEqual(calls, []);
  });

  test('operations work before a keyboard api is registered', () => {
    const { h } = mount();
    actSync(() => h.current.clearSelection());
    actSync(() => h.current.pickFromPalette('Q'));
    assert.equal(h.current.selection, null);
  });

  test('a FEN change drops a board selection but keeps a palette one', () => {
    const { h } = mount();
    actSync(() => h.current.setSelection({ source: 'board', square: [7, 0] }));
    h.rerender({ fen: STARTING_FEN });
    assert.equal(h.current.selection, null);
    actSync(() => h.current.togglePalettePiece('Q'));
    h.rerender({ fen: KINGS });
    assert.equal(h.current.selectedPalettePiece, 'Q');
  });

  test('a board selection survives rerenders with the same FEN', () => {
    const { h } = mount();
    actSync(() => h.current.setSelection({ source: 'board', square: [7, 0] }));
    h.rerender({ fen: KINGS });
    assert.deepStrictEqual(h.current.selectedSquare, [7, 0]);
  });
});

describe('useDisplayedDrop', () => {
  interface Spy {
    drops: unknown[][];
    removes: unknown[][];
    commits: unknown[][];
    popeye: unknown[][];
    shown: PreviewMove[];
    cleared: number;
  }
  const PREVIEW = { text: 'marker', board: parseFEN(KINGS) } as PreviewMove;
  const mount = (
    options: Partial<Parameters<typeof useDisplayedDrop>[0]> = {}
  ) => {
    const spy: Spy = {
      drops: [],
      removes: [],
      commits: [],
      popeye: [],
      shown: [],
      cleared: 0
    };
    const base = {
      fen: KINGS,
      board: parseFEN(KINGS),
      variant: 'standard' as const,
      enforcing: false,
      handlePieceDrop: (...args: unknown[]) => {
        spy.drops.push(args);
        return PREVIEW;
      },
      handlePieceRemove: (...args: unknown[]) => {
        spy.removes.push(args);
      },
      commitPosition: (...args: unknown[]) => {
        spy.commits.push(args);
      },
      movePopeyePiece: (...args: unknown[]) => {
        spy.popeye.push(args);
        return Promise.resolve();
      },
      showAnimation: (move: PreviewMove) => {
        spy.shown.push(move);
      },
      clearAnimation: () => {
        spy.cleared++;
      }
    };
    const h = track(
      renderHook(
        (p: Parameters<typeof useDisplayedDrop>[0]) => useDisplayedDrop(p),
        { ...base, ...options } as Parameters<typeof useDisplayedDrop>[0]
      )
    );
    return { h, spy };
  };

  test('free editing forwards every argument and the preview', () => {
    const { h, spy } = mount();
    const result = h.current.drop('K', 7, 0, 6, 0, false);
    assert.equal(result, PREVIEW);
    assert.deepStrictEqual(spy.drops, [['K', 7, 0, 6, 0, false]]);
    assert.equal(spy.cleared, 1);
  });

  test('free editing forwards palette drops too', () => {
    const { h, spy } = mount();
    h.current.drop('Q', undefined, undefined, 3, 3, true);
    assert.deepStrictEqual(spy.drops, [
      ['Q', undefined, undefined, 3, 3, true]
    ]);
  });

  test('enforcing ignores palette drops and same-square drops', () => {
    const { h, spy } = mount({ enforcing: true });
    assert.equal(
      h.current.drop('Q', undefined, undefined, 3, 3, true),
      undefined
    );
    assert.equal(h.current.drop('K', 7, 0, 7, 0, false), undefined);
    assert.equal(h.current.drop('K', undefined, 0, 6, 0, false), undefined);
    assert.equal(h.current.drop('K', 7, undefined, 6, 0, false), undefined);
    assert.deepStrictEqual(
      [spy.drops, spy.commits, spy.popeye, spy.shown],
      [[], [], [], []]
    );
    assert.equal(spy.cleared, 4);
  });

  test('enforcing a legal standard move commits it and animates', () => {
    const { h, spy } = mount({ enforcing: true });
    assert.equal(h.current.drop('K', 7, 0, 6, 0, false), undefined);
    assert.equal(spy.commits.length, 1);
    const [board, metadata, note] = spy.commits[0] as [
      ChessBoard,
      string,
      MoveNote
    ];
    assert.equal(board[6]![0], 'K');
    assert.equal(metadata, 'b - - 1 1');
    assert.equal(note.kind, 'move');
    assert.equal(note.text, 'Ka2');
    assert.equal(note.description, 'Played Ka2');
    assert.equal(note.move?.fen, KINGS_AFTER_KA2);
    assert.equal(note.move?.board, board);
    assert.equal(spy.shown.length, 1);
    assert.equal(spy.shown[0]!.text, '');
    assert.equal(spy.shown[0]!.board, board);
    assert.equal(spy.shown[0]!.animation, note.move?.animation);
    assert.deepStrictEqual(spy.drops, []);
  });

  test('enforcing treats a same-row move as a move', () => {
    const { h, spy } = mount({ enforcing: true });
    h.current.drop('K', 7, 0, 7, 1, false);
    assert.equal(spy.commits.length, 1);
    assert.equal((spy.commits[0] as [ChessBoard])[0][7]![1], 'K');
  });

  test('enforcing rejects an illegal standard move silently', () => {
    const { h, spy } = mount({ enforcing: true });
    assert.equal(h.current.drop('K', 7, 0, 5, 2, false), undefined);
    assert.deepStrictEqual(
      [spy.drops, spy.commits, spy.popeye, spy.shown],
      [[], [], [], []]
    );
  });

  test('enforcing falls back to a free edit for pieces without rules', () => {
    const board = parseFEN(KINGS);
    board[3]![3] = 'wC';
    const { h, spy } = mount({ enforcing: true, board });
    assert.equal(h.current.drop('wC', 3, 3, 4, 4, false), undefined);
    assert.deepStrictEqual(spy.drops, [['wC', 3, 3, 4, 4, false]]);
    assert.deepStrictEqual(spy.commits, []);
  });

  test('enforcing on the fairy variant delegates to Popeye', () => {
    const { h, spy } = mount({ enforcing: true, variant: 'fairy' });
    assert.equal(h.current.drop('K', 7, 0, 6, 0, false), undefined);
    assert.deepStrictEqual(spy.popeye, [[7, 0, 6, 0]]);
    assert.deepStrictEqual([spy.drops, spy.commits], [[], []]);
  });

  test('removal is only allowed when rules are not enforced', () => {
    const free = mount();
    free.h.current.remove(7, 0);
    assert.deepStrictEqual(free.spy.removes, [[7, 0]]);
    const strict = mount({ enforcing: true });
    strict.h.current.remove(7, 0);
    assert.deepStrictEqual(strict.spy.removes, []);
  });

  test('drop follows the latest enforcement setting', () => {
    const { h, spy } = mount();
    const free = h.current.drop;
    h.rerender({
      fen: KINGS,
      board: parseFEN(KINGS),
      variant: 'standard',
      enforcing: true,
      handlePieceDrop: () => PREVIEW,
      handlePieceRemove: () => {},
      commitPosition: () => {},
      movePopeyePiece: () => {},
      showAnimation: () => {},
      clearAnimation: () => {}
    });
    assert.notEqual(h.current.drop, free);
    assert.equal(
      h.current.drop('Q', undefined, undefined, 1, 1, true),
      undefined
    );
    assert.deepStrictEqual(spy.drops, []);
  });
});

describe('useAnalysisPanel', () => {
  const mount = (variant = 'standard') => {
    const calls: string[] = [];
    const h = track(
      renderHook(() =>
        useAnalysisPanel(variant, {
          clearSelection: () => calls.push('selection'),
          clearAnimation: () => calls.push('animation')
        })
      )
    );
    return { h, calls };
  };
  const state = (h: { current: ReturnType<typeof useAnalysisPanel> }) => [
    h.current.open,
    h.current.mounted,
    h.current.closing
  ];

  test('starts closed and unmounted', () => {
    const { h } = mount();
    assert.deepStrictEqual(state(h), [false, false, false]);
  });

  test('restores the stored open flag per variant', () => {
    localStorage.setItem('analysis-open-fairy', 'true');
    assert.equal(mount('fairy').h.current.open, true);
    assert.equal(mount('standard').h.current.open, false);
  });

  test('toggle opens, mounts, clears the selection and persists', () => {
    const { h, calls } = mount();
    actSync(() => h.current.toggle());
    assert.deepStrictEqual(state(h), [true, true, false]);
    assert.deepStrictEqual(calls, ['selection']);
    h.unmount();
    assert.equal(localStorage.getItem('analysis-open-standard'), 'true');
  });

  test('toggle while open animates the close for 180ms', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h, calls } = mount();
    actSync(() => h.current.toggle());
    calls.length = 0;
    actSync(() => h.current.toggle());
    assert.deepStrictEqual(state(h), [true, true, true]);
    assert.deepStrictEqual(calls, ['selection', 'animation']);
    actSync(() => t.mock.timers.tick(179));
    assert.deepStrictEqual(state(h), [true, true, true]);
    actSync(() => t.mock.timers.tick(1));
    assert.deepStrictEqual(state(h), [false, true, false]);
  });

  test('toggling during the close cancels it and reopens', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.toggle());
    actSync(() => t.mock.timers.tick(100));
    actSync(() => h.current.toggle());
    assert.deepStrictEqual(state(h), [true, true, false]);
    actSync(() => t.mock.timers.tick(500));
    assert.deepStrictEqual(state(h), [true, true, false]);
  });

  test('unmounting clears the pending close timer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const closeTimers: unknown[] = [];
    const cleared: unknown[] = [];
    const realSet = globalThis.setTimeout;
    const realClear = globalThis.clearTimeout;
    stubGlobal('setTimeout', (fn: () => void, ms?: number) => {
      const id = realSet(fn, ms);
      if (ms === 180) closeTimers.push(id);
      return id;
    });
    stubGlobal('clearTimeout', (id: Parameters<typeof clearTimeout>[0]) => {
      cleared.push(id);
      realClear(id);
    });
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.toggle());
    assert.equal(closeTimers.length, 1);
    cleared.length = 0;
    h.unmount();
    assert.equal(cleared.includes(closeTimers[0]), true);
  });

  test('reduced motion closes immediately', () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h, calls } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.close());
    assert.deepStrictEqual(state(h), [false, true, false]);
    assert.deepStrictEqual(calls, ['selection', 'animation']);
  });

  test('system reduced-motion preference is honoured', () => {
    fakeWindow.reduceMotion = true;
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.close());
    assert.deepStrictEqual(state(h), [false, true, false]);
  });

  test('a forced full-motion preference overrides the system setting', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    fakeWindow.reduceMotion = true;
    localStorage.setItem('cv_reduced_motion', '"full"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.close());
    assert.deepStrictEqual(state(h), [true, true, true]);
  });

  test('closing returns focus to a visible trigger when focus was inside', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    const inside = new FakeElement();
    const panel = new FakeElement();
    panel.children.push(inside);
    fakeDocument.panels.set(h.current.panelId, panel);
    fakeDocument.activeElement = inside;
    const hidden = new FakeElement();
    const visible = new FakeElement();
    visible.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      hidden,
      visible
    ]);
    await actAsync(async () => h.current.close());
    assert.deepStrictEqual(hidden.focused, []);
    assert.deepStrictEqual(visible.focused, [{ preventScroll: true }]);
  });

  test('focus falls back to the trigger when it dropped to the body', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    const inside = new FakeElement();
    const panel = new FakeElement();
    panel.children.push(inside);
    fakeDocument.panels.set(h.current.panelId, panel);
    fakeDocument.activeElement = inside;
    const trigger = new FakeElement();
    trigger.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      trigger
    ]);
    await actAsync(async () => {
      h.current.close();
      fakeDocument.activeElement = fakeDocument.body;
    });
    assert.deepStrictEqual(trigger.focused, [{ preventScroll: true }]);
  });

  test('focus is left alone when the user moved it elsewhere', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    const inside = new FakeElement();
    const panel = new FakeElement();
    panel.children.push(inside);
    fakeDocument.panels.set(h.current.panelId, panel);
    fakeDocument.activeElement = inside;
    const trigger = new FakeElement();
    trigger.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      trigger
    ]);
    await actAsync(async () => {
      h.current.close();
      fakeDocument.activeElement = new FakeElement();
    });
    assert.deepStrictEqual(trigger.focused, []);
  });

  test('focus is not moved when it was outside the panel', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    fakeDocument.panels.set(h.current.panelId, new FakeElement());
    fakeDocument.activeElement = fakeDocument.body;
    const trigger = new FakeElement();
    trigger.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      trigger
    ]);
    await actAsync(async () => h.current.close());
    assert.deepStrictEqual(trigger.focused, []);
  });
});

describe('usePanelCloseMotion', () => {
  const TIMING = { duration: 180, easing: 'ease-out' };
  const mount = () => {
    const panel = new FakeElement();
    const h = track(
      renderHook(
        (p: { open: boolean; closing: boolean }) =>
          usePanelCloseMotion(p.open, p.closing),
        { open: true, closing: false }
      )
    );
    (h.current as { current: unknown }).current = panel;
    return { h, panel };
  };
  const heightOf = (panel: FakeElement, height: number) => {
    panel.rect = { left: 0, top: 0, width: 100, height };
  };

  test('eases the panel height from its closing height to the new one', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(panel.animations, [
      {
        keyframes: [
          { height: '200px', overflow: 'clip' },
          { height: '80px', overflow: 'clip' }
        ],
        options: TIMING,
        cancelled: false
      }
    ]);
  });

  test('fades the database search when it is visible', () => {
    const { h, panel } = mount();
    const search = new FakeElement();
    search.rect = { left: 0, top: 0, width: 10, height: 10 };
    panel.nested.set('.editorDbSearch', search);
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(search.animations, [
      {
        keyframes: [{ opacity: 0 }, { opacity: 1 }],
        options: TIMING,
        cancelled: false
      }
    ]);
    assert.equal(panel.animations.length, 1);
  });

  test('a hidden search is not animated', () => {
    const { h, panel } = mount();
    const search = new FakeElement();
    panel.nested.set('.editorDbSearch', search);
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(search.animations, []);
  });

  test('a height change below one pixel is not animated', () => {
    const { h, panel } = mount();
    heightOf(panel, 100);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 100.5);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(panel.animations, []);
  });

  test('a close that was never started from open does not animate', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: false });
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(panel.animations, []);
  });

  test('the remembered height is consumed by a single close', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    h.rerender({ open: true, closing: false });
    h.rerender({ open: false, closing: false });
    assert.equal(panel.animations.length, 1);
  });

  test('running animations are cancelled when the state changes again', () => {
    const { h, panel } = mount();
    const search = new FakeElement();
    search.rect = { left: 0, top: 0, width: 10, height: 10 };
    panel.nested.set('.editorDbSearch', search);
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    h.rerender({ open: true, closing: false });
    assert.equal(panel.animations[0]!.cancelled, true);
    assert.equal(search.animations[0]!.cancelled, true);
  });

  test('unmounting cancels running animations', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    h.unmount();
    assert.equal(panel.animations[0]!.cancelled, true);
  });

  test('without an attached panel nothing happens', () => {
    const h = track(
      renderHook(
        (p: { open: boolean; closing: boolean }) =>
          usePanelCloseMotion(p.open, p.closing),
        { open: true, closing: true }
      )
    );
    h.rerender({ open: false, closing: false });
    assert.equal(h.current.current, null);
  });
});

describe('useEditorCommands', () => {
  const kingBoard = parseFEN(KINGS);
  const MOVE = (before: ChessBoard): PreviewMove => ({
    text: 'Ka2',
    board: kingBoard,
    animation: directMoveAnimation(before, [7, 0], [6, 0])!
  });
  interface Calls {
    log: string[];
    played: unknown[][];
    drops: unknown[][];
    removes: unknown[][];
  }
  const mount = (
    options: {
      board?: ChessBoard;
      analysisOpen?: boolean;
      dropResult?: PreviewMove | undefined;
    } = {}
  ) => {
    const calls: Calls = { log: [], played: [], drops: [], removes: [] };
    const board = options.board ?? kingBoard;
    const h = track(
      renderHook(
        (p: { analysisOpen: boolean }) => {
          const select = useEditorSelection(KINGS);
          const animation = useMoveAnimation();
          const commands = useEditorCommands({
            editor: {
              history: {
                undo: () => calls.log.push('undo'),
                redo: () => calls.log.push('redo'),
                jumpTo: (id: number) => calls.log.push(`jump ${id}`),
                playLine: (...args: unknown[]) => calls.played.push(args)
              },
              board,
              drop: (...args: unknown[]) => {
                calls.drops.push(args);
                return options.dropResult;
              },
              remove: (...args: unknown[]) => {
                calls.removes.push(args);
              }
            } as unknown as Parameters<typeof useEditorCommands>[0]['editor'],
            select,
            animation,
            analysis: {
              open: p.analysisOpen,
              close: () => calls.log.push('close')
            } as unknown as Parameters<typeof useEditorCommands>[0]['analysis'],
            onFlip: () => calls.log.push('flip')
          });
          return { commands, select, animation };
        },
        { analysisOpen: options.analysisOpen ?? false }
      )
    );
    return { h, calls };
  };
  const key = (
    type: string,
    props: Record<string, unknown>,
    target: unknown = null
  ) =>
    actSync(() => {
      fire(fakeWindow, type, { target, isComposing: false, ...props });
    });

  test('keyboard shortcuts drive undo, redo and flip', () => {
    const { h, calls } = mount();
    key('keydown', { key: 'z', ctrlKey: true });
    key('keydown', { key: 'Z', ctrlKey: true, shiftKey: true });
    key('keydown', { key: 'y', metaKey: true });
    key('keydown', { key: 'f' });
    assert.deepStrictEqual(calls.log, ['undo', 'redo', 'redo', 'flip']);
    assert.equal(h.current.select.selection, null);
  });

  test('Escape clears the selection and the active tool', () => {
    const { h } = mount();
    actSync(() => h.current.select.toggleTool('arrow'));
    key('keydown', { key: 'Escape' });
    assert.equal(h.current.select.tool, null);
  });

  test('undo and redo reset selection and animation first', () => {
    const { h, calls } = mount();
    actSync(() => {
      h.current.select.setSelection({ source: 'board', square: [7, 0] });
      h.current.animation.show(MOVE(kingBoard));
    });
    assert.equal(h.current.animation.animated?.id, 1);
    actSync(() => h.current.commands.undo());
    assert.equal(h.current.select.selection, null);
    assert.equal(h.current.animation.animated, null);
    actSync(() => h.current.animation.show(MOVE(kingBoard)));
    actSync(() => h.current.commands.redo());
    assert.equal(h.current.animation.animated, null);
    assert.deepStrictEqual(calls.log, ['undo', 'redo']);
  });

  test('jumpToNode resets the view then jumps', () => {
    const { h, calls } = mount();
    actSync(() => h.current.animation.show(MOVE(kingBoard)));
    actSync(() => h.current.commands.jumpToNode(4));
    assert.equal(h.current.animation.animated, null);
    assert.deepStrictEqual(calls.log, ['jump 4']);
  });

  test('Escape closes an open analysis panel, otherwise clears selection', () => {
    const open = mount({ analysisOpen: true });
    actSync(() =>
      open.h.current.select.setSelection({ source: 'board', square: [7, 0] })
    );
    key('keydown', { key: 'Escape' });
    assert.deepStrictEqual(open.calls.log, ['close']);
    assert.deepStrictEqual(open.h.current.select.selectedSquare, [7, 0]);
    open.h.unmount();
    const closed = mount();
    actSync(() =>
      closed.h.current.select.setSelection({ source: 'board', square: [7, 0] })
    );
    key('keydown', { key: 'Escape' });
    assert.deepStrictEqual(closed.calls.log, []);
    assert.equal(closed.h.current.select.selection, null);
  });

  test('Escape follows the analysis panel state after a rerender', () => {
    const { h, calls } = mount();
    h.rerender({ analysisOpen: true });
    key('keydown', { key: 'Escape' });
    assert.deepStrictEqual(calls.log, ['close']);
  });

  test('typing in an input does not trigger shortcuts', () => {
    const { calls } = mount();
    const input = new FakeElement();
    input.tagName = 'INPUT';
    key('keydown', { key: 'z', ctrlKey: true }, input);
    key('keydown', { key: 'f' }, input);
    key('keydown', { key: 'Delete' }, input);
    assert.deepStrictEqual(calls.log, []);
    assert.deepStrictEqual(calls.removes, []);
  });

  test('Delete removes the selected piece and clears the selection', () => {
    const { h, calls } = mount();
    key('keydown', { key: 'Delete' });
    assert.deepStrictEqual(calls.removes, []);
    actSync(() =>
      h.current.select.setSelection({ source: 'board', square: [7, 0] })
    );
    key('keydown', { key: 'Backspace' });
    assert.deepStrictEqual(calls.removes, [[7, 0]]);
    assert.equal(h.current.select.selection, null);
  });

  test('the keyboard listener is removed on unmount', () => {
    const { h } = mount();
    assert.equal(fakeWindow.listenerCount('keydown'), 1);
    h.unmount();
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
  });

  test('playEngineLine ignores an out-of-range index', () => {
    const { h, calls } = mount();
    actSync(() => h.current.commands.playEngineLine([MOVE(kingBoard)], 1));
    actSync(() => h.current.commands.playEngineLine([], 0));
    actSync(() => h.current.commands.playEngineLine([MOVE(kingBoard)], -1));
    assert.deepStrictEqual(calls.played, []);
  });

  test('playEngineLine animates a move that starts from the shown board', () => {
    const { h, calls } = mount();
    const move = MOVE(kingBoard);
    actSync(() =>
      h.current.select.setSelection({ source: 'board', square: [7, 0] })
    );
    actSync(() => h.current.commands.playEngineLine([move], 0));
    assert.deepStrictEqual(calls.played, [[[move], 0]]);
    assert.equal(h.current.select.selection, null);
    assert.deepStrictEqual(h.current.animation.animated, { id: 1, move });
  });

  test('playEngineLine skips animation for a move from another board', () => {
    const { h, calls } = mount();
    const move = MOVE(parseFEN(STARTING_FEN));
    actSync(() => h.current.commands.playEngineLine([move], 0));
    assert.equal(calls.played.length, 1);
    assert.equal(h.current.animation.animated, null);
  });

  test('clicking a piece selects it and a second click moves it', () => {
    const { h, calls } = mount();
    actSync(() => h.current.commands.selectSquare(7, 0));
    assert.deepStrictEqual(h.current.select.selectedSquare, [7, 0]);
    assert.deepStrictEqual(calls.drops, []);
    actSync(() => h.current.commands.selectSquare(6, 0));
    assert.deepStrictEqual(calls.drops, [['K', 7, 0, 6, 0, false]]);
    assert.equal(h.current.select.selection, null);
  });

  test('clicking the selected piece again deselects it', () => {
    const { h, calls } = mount();
    actSync(() => h.current.commands.selectSquare(7, 0));
    actSync(() => h.current.commands.selectSquare(7, 0));
    assert.equal(h.current.select.selection, null);
    assert.deepStrictEqual(calls.drops, []);
  });

  test('clicking an empty square with nothing selected does nothing', () => {
    const { h, calls } = mount();
    actSync(() => h.current.commands.selectSquare(3, 3));
    assert.equal(h.current.select.selection, null);
    assert.deepStrictEqual(calls.drops, []);
  });

  test('a selected palette piece is placed on click and stays selected', () => {
    const { h, calls } = mount();
    actSync(() => h.current.select.togglePalettePiece('Q'));
    actSync(() => h.current.commands.selectSquare(3, 3));
    assert.deepStrictEqual(calls.drops, [
      ['Q', undefined, undefined, 3, 3, true]
    ]);
    assert.equal(h.current.select.selectedPalettePiece, 'Q');
  });

  test('clicking where the palette piece already stands places nothing', () => {
    const { h, calls } = mount();
    actSync(() => h.current.select.togglePalettePiece('K'));
    actSync(() => h.current.commands.selectSquare(7, 0));
    assert.deepStrictEqual(calls.drops, []);
  });

  test('a played move with animation is shown, one without is not', () => {
    const animated = mount({ dropResult: MOVE(kingBoard) });
    actSync(() => animated.h.current.commands.selectSquare(7, 0));
    actSync(() => animated.h.current.commands.selectSquare(6, 0));
    assert.equal(animated.h.current.animation.animated?.id, 1);
    const plain = mount({ dropResult: { text: 'x', board: kingBoard } });
    actSync(() => plain.h.current.commands.selectSquare(7, 0));
    actSync(() => plain.h.current.commands.selectSquare(6, 0));
    assert.equal(plain.h.current.animation.animated, null);
  });

  test('out-of-range clicks keep the selection', () => {
    const { h } = mount();
    actSync(() => h.current.commands.selectSquare(7, 0));
    actSync(() => h.current.commands.selectSquare(8, 8));
    assert.deepStrictEqual(h.current.select.selectedSquare, [7, 0]);
  });

  test('deleteSelected does nothing without a selection', () => {
    const { h, calls } = mount();
    actSync(() => h.current.commands.deleteSelected());
    assert.deepStrictEqual(calls.removes, []);
  });
});

describe('fairyPaletteModel', () => {
  test('asColor accepts only black and neutral, defaulting to white', () => {
    assert.equal(asColor('b'), 'b');
    assert.equal(asColor('n'), 'n');
    assert.equal(asColor('w'), 'w');
    for (const value of ['', 'x', 'B', null, undefined, 1, {}])
      assert.equal(asColor(value), 'w');
  });

  test('entry names the symbol cell', () => {
    assert.deepStrictEqual(entry('n', 'K', 0), {
      piece: 'nK',
      name: 'neutral king'
    });
    assert.deepStrictEqual(entry('b', 'P', 90), {
      piece: 'bP90',
      name: 'black pawn (90°)'
    });
    assert.deepStrictEqual(entry('w', 'C', 0), {
      piece: 'wC',
      name: 'white circle'
    });
  });

  test('pieceGroups lists six pieces per color in palette order', () => {
    assert.deepStrictEqual(
      pieceGroups(0).map((group) => [
        group.label,
        group.entries.map((e) => e.piece)
      ]),
      [
        ['White', ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP']],
        ['Black', ['bK', 'bQ', 'bR', 'bB', 'bN', 'bP']],
        ['Neutral', ['nK', 'nQ', 'nR', 'nB', 'nN', 'nP']]
      ].map(([label, pieces]) => [
        label,
        (pieces as string[]).map(
          (p) => entry(p[0] as 'w', p[1] as 'K', 0).piece
        )
      ])
    );
  });

  test('pieceGroups applies the rotation to rotatable pieces', () => {
    const white = pieceGroups(90)[0]!;
    assert.deepStrictEqual(
      white.entries.map((e) => e.piece),
      ['wK90', 'wQ90', 'wR90', 'wB90', 'wN90', 'wP90']
    );
  });

  test('COLOR_OPTIONS mirror COLORS', () => {
    assert.deepStrictEqual(COLOR_OPTIONS, [
      { value: 'w', label: 'White' },
      { value: 'b', label: 'Black' },
      { value: 'n', label: 'Neutral' }
    ]);
  });

  test('TABS pair every full label with its mobile short label', () => {
    assert.deepStrictEqual(TABS, [
      { id: 'symbols', label: 'Symbols', shortLabel: 'Symbols' },
      { id: 'named', label: 'Named pieces', shortLabel: 'Named' }
    ]);
  });
});

describe('usePaletteKeyboard', () => {
  interface Opts {
    selected?: string | null;
    fairy?: boolean;
    enabled?: boolean;
    withPick?: boolean;
  }
  const mount = (initial: Opts = {}) => {
    const picks: string[] = [];
    const onPick = (piece: string) => picks.push(piece);
    const h = track(
      renderHook(
        (p: Opts) =>
          usePaletteKeyboard({
            selected: p.selected ?? null,
            fairy: p.fairy ?? false,
            enabled: p.enabled ?? true,
            onPick: p.withPick === false ? undefined : onPick
          }),
        initial
      )
    );
    return { h, picks };
  };
  const press = (props: Record<string, unknown>) => {
    let event!: Event;
    actSync(() => {
      event = fire(fakeWindow, 'keydown', {
        key: '',
        code: '',
        shiftKey: false,
        repeat: false,
        isComposing: false,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        target: null,
        ...props
      });
    });
    return event;
  };

  test('digits pick the symbol in the current color', () => {
    const { picks } = mount();
    const event = press({ key: '2', code: 'Digit2' });
    assert.equal(event.defaultPrevented, true);
    press({ key: '6', code: 'Digit6' });
    assert.deepStrictEqual(picks, ['Q', 'P']);
  });

  test('the physical digit key wins over shifted characters', () => {
    const { picks } = mount();
    press({ key: '@', code: 'Digit2', shiftKey: true });
    assert.deepStrictEqual(picks, ['Q']);
  });

  test('digits keep the selected piece color', () => {
    const { picks } = mount({ selected: 'q' });
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['k']);
  });

  test('fairy-only digits need the fairy palette', () => {
    const plain = mount();
    const event = press({ key: '7', code: 'Digit7' });
    assert.equal(event.defaultPrevented, false);
    assert.deepStrictEqual(plain.picks, []);
    plain.h.unmount();
    const fairy = mount({ fairy: true });
    press({ key: '7', code: 'Digit7' });
    assert.deepStrictEqual(fairy.picks, ['wC']);
  });

  test('c cycles colors forward and shift-c backward', () => {
    const { picks } = mount({ selected: 'Q', fairy: true });
    press({ key: 'c', code: 'KeyC' });
    press({ key: 'C', code: 'KeyC', shiftKey: true });
    assert.deepStrictEqual(picks, ['q', 'nQ']);
  });

  test('r rotates from the last picked piece in fairy mode only', () => {
    const fairy = mount({ fairy: true });
    press({ key: 'r', code: 'KeyR' });
    press({ key: 'R', code: 'KeyR', shiftKey: true });
    assert.deepStrictEqual(fairy.picks, ['wP90', 'P']);
    fairy.h.unmount();
    const plain = mount();
    const event = press({ key: 'r', code: 'KeyR' });
    assert.equal(event.defaultPrevented, false);
    assert.deepStrictEqual(plain.picks, []);
  });

  test('ignored events: modifiers, repeat, composing, prevented, text entry', () => {
    const { picks } = mount();
    const input = new FakeElement();
    input.tagName = 'INPUT';
    const dialog = new FakeElement();
    dialog.dialogAncestor = true;
    for (const extra of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { repeat: true },
      { isComposing: true },
      { target: input },
      { target: dialog }
    ]) {
      const event = press({ key: '1', code: 'Digit1', ...extra });
      assert.equal(event.defaultPrevented, false);
    }
    assert.deepStrictEqual(picks, []);
  });

  test('an already prevented keydown is not handled again', () => {
    const { picks } = mount();
    const prior = (event: Event) => event.preventDefault();
    fakeWindow.addEventListener('keydown', prior);
    fakeWindow.listeners.get('keydown')!.delete(prior);
    const first = new Map(fakeWindow.listeners.get('keydown'));
    fakeWindow.listeners.set(
      'keydown',
      new Map<(event: Event) => void, boolean>([[prior, false], ...first])
    );
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, []);
  });

  test('unrelated keys are not consumed', () => {
    const { picks } = mount();
    const event = press({ key: 'x', code: 'KeyX' });
    assert.equal(event.defaultPrevented, false);
    assert.deepStrictEqual(picks, []);
  });

  test('disabled or pick-less hooks register no listener', () => {
    mount({ enabled: false });
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
    mount({ withPick: false });
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
  });

  test('unmounting and disabling remove the listener', () => {
    const { h } = mount();
    assert.equal(fakeWindow.listenerCount('keydown'), 1);
    h.rerender({ enabled: false });
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
    h.rerender({ enabled: true });
    assert.equal(fakeWindow.listenerCount('keydown'), 1);
    h.unmount();
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
  });

  test('the last selected piece keeps its color after deselection', () => {
    const { h, picks } = mount({ selected: 'q' });
    h.rerender({ selected: null });
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['k']);
  });

  test('the returned pick forwards and remembers the piece', () => {
    const { h, picks } = mount();
    actSync(() => h.current('r'));
    assert.deepStrictEqual(picks, ['r']);
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['r', 'k']);
  });

  test('a shortcut pick is remembered for the next shortcut', () => {
    const { picks } = mount();
    press({ key: 'c', code: 'KeyC' });
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['p', 'k']);
  });

  test('the returned pick tolerates a missing handler', () => {
    const { h } = mount({ withPick: false });
    actSync(() => h.current('Q'));
    assert.equal(typeof h.current, 'function');
  });
});
