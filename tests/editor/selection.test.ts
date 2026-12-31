import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { parseFEN } from 'problemist/fairy';

import type { PreviewMove } from '@/lib/engines/core/types';
import type { ChessBoard } from '@/lib/types';
import type { BoardMoveOutcome } from '@/modules/analysis/tree/editorMoves';
import type { MoveNote } from '@/modules/analysis/tree/model';
import { type BoardMarks, NO_MARKS } from '@/modules/board/boardMarks';
import type { BoardKeyboardApi } from '@/modules/board/components/InteractiveBoard';
import { useDisplayedDrop } from '@/modules/editor/hooks/useDisplayedDrop';
import { useEditorSelection } from '@/modules/editor/hooks/useEditorSelection';

import { actSync, renderHook } from '@tests/support/dom';

import { KINGS, KINGS_AFTER_KA2, track } from './editorSetup';

const MARKS: BoardMarks = {
  shapes: [{ from: [6, 4], to: [4, 4], brush: 'green' }],
  highlights: []
};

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
      readMarks: () => MARKS,
      writeMarks: () => calls.push('writeMarks'),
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

  test('choosing a tool drops what is held and gives the arrow tool the keyboard', () => {
    const { h, api, calls } = mount();
    actSync(() => h.current.registerKeyboardApi(api));
    actSync(() => h.current.toggleTool('erase'));
    assert.deepEqual(calls.splice(0), ['clearHeld']);
    actSync(() => h.current.toggleTool('arrow'));
    assert.deepEqual(calls.splice(0), ['clearHeld', 'focus']);
    actSync(() => h.current.toggleTool('arrow'));
    assert.deepEqual(calls.splice(0), ['clearHeld']);
    assert.equal(h.current.marks, 0);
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

  test('readMarks asks the board and is empty before it registers', () => {
    const { h, api } = mount();
    assert.deepEqual(h.current.readMarks(), NO_MARKS);
    actSync(() => h.current.registerKeyboardApi(api));
    assert.equal(h.current.readMarks(), MARKS);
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
    asked: string[][];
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
      asked: [],
      shown: [],
      cleared: 0
    };
    const base = {
      fen: KINGS,
      board: parseFEN(KINGS),
      variant: 'standard' as const,
      enforcing: false,
      turnOpen: true,
      askPromotion: (options: readonly BoardMoveOutcome[]) => {
        spy.asked.push(options.map(({ note }) => note.text));
      },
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
        { ...base, ...options }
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

  describe('with the rules off in fairy', () => {
    const board = parseFEN(KINGS);
    board[3]![3] = 'wC';

    test('Popeye is asked when the site cannot judge the move itself', () => {
      const { h, spy } = mount({ variant: 'fairy', board });
      assert.equal(h.current.drop('K', 7, 0, 6, 0, false), undefined);
      assert.deepStrictEqual(spy.popeye[0]!.slice(0, 4), [7, 0, 6, 0]);
      assert.deepStrictEqual([spy.drops, spy.shown], [[], []]);
      (spy.popeye[0]![4] as () => void)();
      assert.deepStrictEqual(spy.drops, [['K', 7, 0, 6, 0, false]]);
      assert.deepStrictEqual(spy.shown, [PREVIEW]);
    });

    test('known pieces, palette drops and Standard never wait for Popeye', () => {
      const known = mount({ variant: 'fairy' });
      known.h.current.drop('K', 7, 0, 6, 0, false);
      const palette = mount({ variant: 'fairy', board });
      palette.h.current.drop('Q', undefined, undefined, 3, 4, true);
      const standard = mount({ board });
      standard.h.current.drop('wC', 3, 3, 4, 4, false);
      for (const { spy } of [known, palette, standard])
        assert.deepStrictEqual([spy.popeye.length, spy.drops.length], [0, 1]);
    });
  });

  test('removal is only allowed when rules are not enforced', () => {
    const free = mount();
    free.h.current.remove(7, 0);
    assert.deepStrictEqual(free.spy.removes, [[7, 0]]);
    const told: unknown[][] = [];
    const strict = mount({
      enforcing: true,
      onNotify: (...args: unknown[]) => void told.push(args)
    });
    strict.h.current.remove(7, 0);
    assert.deepStrictEqual(strict.spy.removes, []);
    assert.deepStrictEqual(told, [
      ['Turn off "Enforce chess rules" to remove pieces.', 'info']
    ]);
  });

  test('drop follows the latest enforcement setting', () => {
    const { h, spy } = mount();
    const free = h.current.drop;
    h.rerender({
      fen: KINGS,
      board: parseFEN(KINGS),
      variant: 'standard',
      enforcing: true,
      turnOpen: true,
      askPromotion: () => {},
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
