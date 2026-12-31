import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import type { PopeyeMove } from 'problemist/popeye';
import { useState } from 'react';

import { PopeyeMoveResolver } from '@/lib/engines/popeye/moves';
import { promotionMoves } from '@/modules/analysis/tree/editorMoves';
import { currentNode } from '@/modules/analysis/tree/nodes';
import { useEditorBoard } from '@/modules/editor/hooks/useEditorBoard';
import { useEditorSelection } from '@/modules/editor/hooks/useEditorSelection';
import { useMoveAnimation } from '@/modules/editor/hooks/useMoveAnimation';

import { snapshot } from '@tests/analysis/analysisFixtures';
import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { stubGlobal } from '@tests/support/globals';

import { KINGS, track } from './editorSetup';

import '@tests/support/domEnvironment';

const PAWN = '1n5k/P7/8/8/8/8/7p/K7 w - - 3 5';
type Variant = 'standard' | 'fairy';

function useEditor(start: string, variant: Variant, enforcing: boolean) {
  const [fen, setFen] = useState(start);
  const select = useEditorSelection(fen);
  const animation = useMoveAnimation();
  const editor = useEditorBoard({
    fen,
    variant,
    pieceStyle: 'cburnett',
    enforcing,
    replacement: null,
    onFenChange: setFen,
    onNotify: undefined,
    select,
    animation
  });
  return { fen, setFen, animation, editor };
}

describe('promotion moves', () => {
  const texts = (...args: Parameters<typeof promotionMoves>) =>
    promotionMoves(...args).map(({ note }) => note.text);

  test('every piece is offered, for a step and for a capture', () => {
    const position = snapshot(PAWN);
    assert.deepEqual(texts(position, [1, 0], [0, 0]), [
      'a8=Q',
      'a8=R',
      'a8=B',
      'a8=N'
    ]);
    assert.deepEqual(texts(position, [1, 0], [0, 1]), [
      'axb8=Q+',
      'axb8=R+',
      'axb8=B',
      'axb8=N'
    ]);
  });

  test('the chosen piece stands on the board and the turn passes', () => {
    const [, , , knight] = promotionMoves(snapshot(PAWN), [1, 0], [0, 0]);
    assert.equal(knight!.position.board[0]![0], 'N');
    assert.equal(knight!.position.board[1]![0], '');
    assert.equal(knight!.position.metadata.fenMetadata, 'b - - 0 5');
    assert.equal(knight!.note.move, knight!.preview);
  });

  test('the other side promotes only as an opening move', () => {
    const position = snapshot(PAWN);
    assert.deepEqual(texts(position, [6, 7], [7, 7]), []);
    assert.deepEqual(texts(position, [6, 7], [7, 7], true), [
      'h1=Q+',
      'h1=R+',
      'h1=B',
      'h1=N'
    ]);
  });

  test('nothing is asked for other moves, pieces and conditions', () => {
    const position = snapshot(PAWN);
    assert.deepEqual(texts(position, [1, 0], [0, 2]), []);
    assert.deepEqual(texts(position, [7, 0], [7, 1]), []);
    assert.deepEqual(texts(snapshot(KINGS), [3, 3], [0, 3]), []);
    const circe = snapshot(
      'BeginProblem\nCondition Circe\nPieces White Ka1 Pa7\nPieces Black Kh8\nEndProblem'
    );
    assert.deepEqual(texts(circe, [1, 0], [0, 0]), []);
  });
});

describe('promoting on the board', () => {
  beforeEach(() => {
    localStorage.clear();
    stubGlobal(
      'Image',
      class {
        src = '';
      }
    );
    stubGlobal('fetch', () => new Promise(() => {}));
  });
  const mount = (start: string, variant: Variant, enforcing: boolean) =>
    track(renderHook(() => useEditor(start, variant, enforcing)));

  for (const [variant, enforcing, step, knight] of [
    ['standard', false, 'a8', 'N'],
    ['standard', true, 'a8', 'N'],
    ['fairy', false, 'a7-a8', 'S']
  ] as const)
    test(`${variant}, rules ${enforcing ? 'on' : 'off'}: asks, then plays the choice`, () => {
      const h = mount(PAWN, variant, enforcing);
      actSync(() => void h.current.editor.drop('P', 1, 0, 0, 0, false));
      assert.equal(h.current.fen, PAWN);
      const { moves } = h.current.editor.moveChoices;
      assert.deepEqual(
        moves.map(({ text }) => text),
        ['Q', 'R', 'B', knight].map((letter) => `${step}=${letter}`)
      );
      actSync(() => moves[1]!.play());
      assert.equal(h.current.fen, 'Rn5k/8/8/8/8/8/7p/K7 b - - 0 5');
      assert.equal(currentNode(h.current.editor.tree).note.text, `${step}=R`);
      assert.equal(h.current.animation.animated?.move.text, `${step}=R`);
      assert.deepEqual(h.current.editor.moveChoices.moves, []);
      actSync(() => h.current.setFen(PAWN));
      assert.deepEqual(h.current.editor.moveChoices.moves, []);
    });

  test('cancelling leaves the pawn, another position closes the question', () => {
    const h = mount(PAWN, 'standard', false);
    const ask = () =>
      actSync(() => void h.current.editor.drop('P', 1, 0, 0, 0, false));
    ask();
    actSync(() => h.current.editor.moveChoices.cancel());
    assert.equal(h.current.fen, PAWN);
    assert.deepEqual(h.current.editor.moveChoices.moves, []);
    ask();
    assert.equal(h.current.editor.moveChoices.moves.length, 4);
    actSync(() => h.current.setFen(KINGS));
    assert.deepEqual(h.current.editor.moveChoices.moves, []);
  });

  test('castling in a problem is left to Popeye, a plain king move is not', async (t) => {
    const asked: unknown[][] = [];
    t.mock.method(
      PopeyeMoveResolver.prototype,
      'resolve',
      async (...args: unknown[]): Promise<PopeyeMove[]> => {
        asked.push(args.slice(1, 4));
        return [];
      }
    );
    const castling =
      'BeginProblem\nPieces White Ke1 Rh1\nPieces Black Kb8\nEndProblem';
    const h = mount(castling, 'fairy', false);
    const drop = async (piece: string, col: number, to: [number, number]) => {
      actSync(() => h.current.setFen(castling));
      await actAsync(async () => {
        h.current.editor.drop(piece, 7, col, ...to, false);
        await new Promise((resolve) => setImmediate(resolve));
      });
    };
    await drop('K', 4, [7, 6]);
    assert.deepEqual(asked, [['w', 60, 62]]);
    await drop('K', 4, [7, 5]);
    await drop('K', 4, [7, 1]);
    await drop('K', 4, [5, 6]);
    await drop('R', 7, [5, 6]);
    assert.equal(asked.length, 1);
  });
});
