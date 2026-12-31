import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { parseFEN, positionContext, serializePosition } from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { useState } from 'react';

import { moveBoardCell } from '@/lib/chess/boardUpdates';
import { PopeyeMoveResolver } from '@/lib/engines/popeye/moves';
import type { BoardKeyboardApi } from '@/modules/board/components/InteractiveBoard';
import { useEditorBoard } from '@/modules/editor/hooks/useEditorBoard';
import { useEditorSelection } from '@/modules/editor/hooks/useEditorSelection';
import { useMoveAnimation } from '@/modules/editor/hooks/useMoveAnimation';

import { settle } from '@tests/support/appHarness';
import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { stubGlobal } from '@tests/support/globals';

import { KINGS, track } from './editorSetup';

const board = parseFEN(KINGS);
const moved = moveBoardCell(board, 7, 0, 6, 0);
const move: PopeyeMove = {
  text: 'Ka1-a2',
  board: moved,
  animation: { before: board, motions: [] },
  intent: { from: 56, to: 48, capture: -1, via: -1, exchange: false }
};

function useEditor(variant: 'standard' | 'fairy') {
  const [fen, setFen] = useState(KINGS);
  const select = useEditorSelection(fen);
  const animation = useMoveAnimation();
  const editor = useEditorBoard({
    fen,
    variant,
    pieceStyle: 'cburnett',
    enforcing: true,
    replacement: null,
    onFenChange: setFen,
    onNotify: undefined,
    select,
    animation
  });
  return { fen, setFen, select, animation, editor };
}

describe('the board of the editor', () => {
  beforeEach(() => {
    localStorage.clear();
    stubGlobal(
      'Image',
      class {
        src = '';
      }
    );
  });
  const mount = (variant: 'standard' | 'fairy') =>
    track(renderHook(() => useEditor(variant)));

  test('a move checked by Popeye is played, recorded, animated and remembered', async (t) => {
    const asked: unknown[][] = [];
    t.mock.method(
      PopeyeMoveResolver.prototype,
      'resolve',
      async (...args: unknown[]) => {
        asked.push(args);
        return [move];
      }
    );
    const h = mount('fairy');
    let released = 0;
    h.current.select.registerKeyboardApi({
      clearHeld: () => void released++
    } as BoardKeyboardApi);
    actSync(() =>
      h.current.select.setSelection({
        source: 'board',
        square: [7, 0]
      })
    );
    await actAsync(async () => {
      h.current.editor.drop('K', 7, 0, 6, 0, false);
      await settle();
    });
    const { editor, animation, select, fen } = h.current;
    assert.equal(asked.length, 1);
    assert.equal(released, 1);
    assert.deepEqual(editor.board, moved);
    assert.equal(
      fen,
      serializePosition(
        moved,
        positionContext(KINGS.replace('w - - 0', 'b - - 1'))
      )
    );
    assert.equal(select.selection, null);
    assert.equal(animation.animated?.move, move);
    const { note } = editor.tree.nodes[editor.tree.current]!;
    assert.deepEqual(
      [note.kind, note.text, note.description],
      ['move', 'Ka1-a2', 'Popeye move: Ka1-a2']
    );
    assert.deepEqual(editor.popeyeMoves.previousMove, move.intent);
  });

  test('a mate checked by Popeye is written as a mate', async (t) => {
    const start = '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1';
    const board = parseFEN('7k/6Q1/5K2/8/8/8/8/8 w - - 0 1');
    t.mock.method(PopeyeMoveResolver.prototype, 'resolve', async () => [
      {
        ...move,
        text: 'Qg2-g7 +',
        board,
        intent: { ...move.intent, from: 54, to: 14 }
      }
    ]);
    const h = mount('fairy');
    actSync(() => h.current.setFen(start));
    await actAsync(async () => {
      h.current.editor.drop('Q', 6, 6, 1, 6, false);
      await settle();
    });
    const { tree } = h.current.editor;
    assert.equal(tree.nodes[tree.current]!.note.text, 'Qg2-g7 #');
  });

  test('a position given from outside is shown at once', () => {
    const h = mount('standard');
    actSync(() => h.current.setFen('8/8/8/8/8/8/8/1K5k w - - 0 1'));
    assert.equal(h.current.editor.board[7]![1], 'K');
    assert.equal(h.current.editor.board[7]![0], '');
    actSync(() => void h.current.editor.drop('K', 7, 1, 6, 1, false));
    assert.equal(h.current.editor.board[6]![1], 'K');
    actSync(() => h.current.setFen(KINGS));
    assert.equal(h.current.editor.board[7]![0], 'K');
    assert.equal(h.current.editor.board[6]![1], '');
  });

  test('only a selected square has destinations', () => {
    const h = mount('standard');
    assert.equal(h.current.editor.hints.length, 0);
    actSync(() =>
      h.current.select.setSelection({
        source: 'board',
        square: [7, 0]
      })
    );
    assert.deepEqual(h.current.editor.hints.map(({ to }) => to.join()).sort(), [
      '6,0',
      '6,1',
      '7,1'
    ]);
  });
});
