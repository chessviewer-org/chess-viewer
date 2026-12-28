import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createEmptyBoard, STARTING_FEN } from 'problemist';
import { parseFEN } from 'problemist/fairy';

import { logger } from '@/lib/platform/logger';
import type { ChessBoard } from '@/lib/types';
import { restoreAnalysisTree } from '@/modules/analysis/tree/storage';
import { useInteractiveBoard } from '@/modules/editor/hooks/useInteractiveBoard';

import { actSync, renderHook } from '@tests/support/dom';

import { KINGS, KINGS_AFTER_KA2, KINGS_AND_QUEEN, track } from './editorSetup';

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

  test('replacing an untouched position can be undone and redone', () => {
    const { handle, fens } = mount();
    actSync(() =>
      handle.current.replacePosition({ before: KINGS, after: STARTING_FEN })
    );
    assert.equal(handle.current.canUndo, true);
    actSync(() => handle.current.undo());
    actSync(() => handle.current.redo());
    assert.deepStrictEqual(fens, [STARTING_FEN, KINGS, STARTING_FEN]);
  });

  test('replacing an edited position keeps the earlier steps', () => {
    const { handle } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() =>
      handle.current.replacePosition({
        before: KINGS_AND_QUEEN,
        after: STARTING_FEN
      })
    );
    actSync(() => handle.current.undo());
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS_AND_QUEEN));
    actSync(() => handle.current.undo());
    assert.deepStrictEqual(handle.current.board, parseFEN(KINGS));
  });

  test('replacing a position with itself or an invalid one changes nothing', () => {
    const { handle, fens } = mount();
    for (const after of [KINGS, 'not a fen'])
      actSync(() => handle.current.replacePosition({ before: KINGS, after }));
    assert.deepStrictEqual(fens, []);
    assert.equal(handle.current.canUndo, false);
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

  test('a position from outside ends the offer to restore', () => {
    const { handle } = mount();
    actSync(() =>
      handle.current.handlePieceDrop('Q', undefined, undefined, 0, 0, true)
    );
    actSync(() => handle.current.editHistory({ type: 'delete', id: 1 }));
    actSync(() => handle.current.syncFromFen('4k3/8/8/8/8/8/8/R3K3 w - - 0 1'));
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
