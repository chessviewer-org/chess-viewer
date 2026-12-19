import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN, positionContext } from '@/lib/chess/fenParser';
import { useLatexProject } from '@/views/latex/hooks/useLatexProject';
import { useStudioBoard } from '@/views/latex/hooks/useStudioBoard';

import { actSync, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs } from '@tests/support/globals';
import { session, storage } from '@tests/support/pagesEnv';

beforeEach(() => {
  storage.clear();
  session.clear();
  installFakeIndexedDb();
});
afterEach(() => {
  storage.clear();
  session.clear();
  restoreStubs();
});

const mount = () =>
  renderHook(() => {
    const studio = useLatexProject(true);
    const selected = studio.project.positions.find(
      (p) => p.id === studio.project.selectedId
    );
    const board = useStudioBoard(selected?.fen || '', (fen) => {
      if (selected) studio.actions.commitPosition(selected.id, fen);
    });
    return { ...studio, board };
  });

test('board clicks, drag placement and erase are individual project history steps', () => {
  const h = mount();
  actSync(() => h.current.actions.addFen(STARTING_FEN));
  const id = h.current.project.selectedId;
  actSync(() =>
    h.current.actions.updatePosition(id, {
      author: 'Author',
      solution: 'Solution'
    })
  );
  const original = h.current.project;
  actSync(() => h.current.board.selectSquare(6, 4));
  assert.deepEqual(h.current.board.selection.selectedSquare, [6, 4]);
  actSync(() => h.current.board.selectSquare(4, 4));
  const moved = h.current.project;
  assert.equal(parseFEN(moved.positions[0]!.fen)[4]![4], 'P');
  assert.match(moved.positions[0]!.fen, /b KQkq e3 0 1$/);
  actSync(() => h.current.board.drop('Q', undefined, undefined, 3, 4, true));
  const placed = h.current.project;
  assert.equal(parseFEN(placed.positions[0]!.fen)[3]![4], 'Q');
  actSync(() => h.current.board.remove(3, 4));
  const erased = h.current.project;
  assert.equal(parseFEN(erased.positions[0]!.fen)[3]![4], '');
  for (const expected of [placed, moved, original]) {
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, expected);
  }
  for (const expected of [moved, placed, erased]) {
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, expected);
  }
  assert.equal(h.current.project.positions[0]!.author, 'Author');
  assert.equal(h.current.project.positions[0]!.solution, 'Solution');
  assert.equal(storage.getItem('analysis-tree-standard'), null);
  h.unmount();
});

test('palette placement persists until cancelled and board selection cannot leak to another diagram', () => {
  const h = mount();
  actSync(() => h.current.actions.addFen(STARTING_FEN));
  const first = h.current.project.selectedId;
  actSync(() => h.current.board.selection.togglePalettePiece('Q'));
  actSync(() => h.current.board.selectSquare(3, 0));
  actSync(() => h.current.board.selectSquare(3, 1));
  assert.equal(h.current.board.selection.selectedPalettePiece, 'Q');
  assert.equal(parseFEN(h.current.project.positions[0]!.fen)[3]![1], 'Q');
  actSync(() => h.current.board.selection.clearSelection());
  actSync(() => h.current.board.selectSquare(3, 0));
  actSync(() => h.current.actions.addFen('8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1'));
  assert.equal(h.current.board.selection.selectedSquare, null);
  actSync(() => h.current.board.selectSquare(3, 0));
  assert.equal(h.current.project.positions[0]!.id, first);
  assert.equal(parseFEN(h.current.project.positions[1]!.fen)[3]![0], '');
  h.unmount();
});

test('fairy edits preserve problem language, conditions, twins and position metadata', () => {
  let value =
    'BeginProblem\nStipulation h#2\nCondition Circe\nPieces White Ke1 Gd2 Black Ke8\nTwin b) Move d2 d3\nEndProblem';
  const h = renderHook(
    (p: { fen: string }) =>
      useStudioBoard(p.fen, (fen) => {
        value = fen;
      }),
    { fen: value }
  );
  const context = positionContext(value);
  actSync(() => h.current.drop('wT', undefined, undefined, 4, 0, true));
  assert.equal(parseFEN(value)[4]![0], 'wT');
  assert.deepEqual(positionContext(value).commands, context.commands);
  h.rerender({ fen: value });
  actSync(() => h.current.remove(4, 0));
  assert.equal(parseFEN(value)[4]![0], '');
  assert.deepEqual(positionContext(value).commands, context.commands);
  h.unmount();
});

test('invalid positions and unchanged drops never overwrite a document', () => {
  const writes: string[] = [];
  const h = renderHook(
    (p: { fen: string }) => useStudioBoard(p.fen, (fen) => writes.push(fen)),
    { fen: '' }
  );
  assert.equal(h.current.snapshot, null);
  actSync(() => {
    h.current.drop('Q', undefined, undefined, 3, 0, true);
    h.current.remove(3, 0);
    h.current.selectSquare(3, 0);
  });
  assert.deepEqual(writes, []);
  h.rerender({ fen: STARTING_FEN });
  actSync(() => {
    h.current.drop('P', 6, 0, 6, 0, false);
    h.current.remove(3, 0);
    h.current.drop('P', undefined, undefined, 6, 0, true);
  });
  assert.deepEqual(writes, []);
  h.unmount();
});
