import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { parseFEN } from 'problemist/fairy';
import { directMoveAnimation } from 'problemist/rules';

import type { PreviewMove } from '@/lib/engines/core/types';
import type { ChessBoard } from '@/lib/types';
import { selectAnalysisNode } from '@/modules/analysis/tree/operations';
import { useEditorCommands } from '@/modules/editor/hooks/useEditorCommands';
import { useEditorSelection } from '@/modules/editor/hooks/useEditorSelection';
import { useMoveAnimation } from '@/modules/editor/hooks/useMoveAnimation';

import { branchedGame } from '@tests/analysis/analysisFixtures';
import { actSync, renderHook } from '@tests/support/dom';
import { FakeElement, fakeWindow, fire } from '@tests/support/editorEnv';

import { KINGS, track } from './editorSetup';

describe('useEditorCommands', () => {
  const kingBoard = parseFEN(KINGS);
  const MOVE = (before: ChessBoard): PreviewMove => ({
    text: 'Ka2',
    board: kingBoard,
    animation: directMoveAnimation(before, [7, 0], [6, 0])!
  });
  const { tree, e5 } = branchedGame();
  const game = selectAnalysisNode(tree, e5);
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
      enforcing?: boolean;
      hints?: Array<{ to: [number, number]; capture: boolean }>;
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
              tree: game,
              enforcing: options.enforcing ?? false,
              hints: options.hints ?? [],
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

  describe('a click on another piece of the same side', () => {
    const board = parseFEN('6nk/8/8/8/8/8/8/KR6 w - - 0 1');
    const click = (
      options: Parameters<typeof mount>[0],
      ...[row, col]: [number, number]
    ) => {
      const { h, calls } = mount({ board, ...options });
      actSync(() => h.current.commands.selectSquare(7, 0));
      actSync(() => h.current.commands.selectSquare(row, col));
      return [h.current.select.selectedSquare, calls.drops.length];
    };

    test('selects it while the rules are on', () => {
      assert.deepEqual(click({ enforcing: true }, 7, 1), [[7, 1], 0]);
      assert.deepEqual(click({ enforcing: true }, 0, 6), [null, 1]);
      assert.deepEqual(click({ enforcing: true }, 6, 0), [null, 1]);
    });

    test('plays when the condition allows that capture', () => {
      const hints = [{ to: [7, 1] as [number, number], capture: true }];
      assert.deepEqual(click({ enforcing: true, hints }, 7, 1), [null, 1]);
    });

    test('selects it when only the row or the column is allowed', () => {
      for (const to of [
        [7, 3],
        [5, 1]
      ] as Array<[number, number]>)
        assert.deepEqual(
          click({ enforcing: true, hints: [{ to, capture: false }] }, 7, 1),
          [[7, 1], 0]
        );
    });

    test('releases the piece the keyboard holds', () => {
      const { h } = mount({ board });
      let released = 0;
      h.current.select.registerKeyboardApi({
        clearHeld: () => void released++
      } as unknown as Parameters<
        typeof h.current.select.registerKeyboardApi
      >[0]);
      actSync(() => h.current.commands.selectSquare(7, 0));
      assert.equal(released, 1);
    });

    test('replaces the piece while the rules are off', () => {
      assert.deepEqual(click({}, 7, 1), [null, 1]);
    });
  });

  test('with analysis open the arrow keys walk the game', () => {
    const { h, calls } = mount({ analysisOpen: true });
    const keys = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'];
    for (const name of keys) key('keydown', { key: name });
    assert.deepEqual(calls.log, ['jump 0', 'jump 1', 'jump 3', 'jump 3']);
    calls.log.length = 0;
    h.rerender({ analysisOpen: false });
    for (const name of keys) key('keydown', { key: name });
    assert.deepEqual(calls.log, []);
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
