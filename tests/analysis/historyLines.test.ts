import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { setBoardCell } from '@/lib/chess/boardUpdates';
import {
  appendAnalysisPosition,
  selectAnalysisNode
} from '@/modules/analysis/tree/operations';
import { HistoryLine } from '@/modules/analysis/tree/view/HistoryLines';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

import { branchedGame, playEditor } from './analysisFixtures';

afterEach(cleanup);

function show(
  draftMove?: number,
  given?: ReturnType<typeof branchedGame>['tree']
) {
  const { tree: game, ...ids } = branchedGame();
  const tree = given ?? game;
  const selected: number[] = [];
  let cancelled = 0;
  render(
    h(HistoryLine, {
      tree,
      start: tree.nodes[0]!.children[0]!,
      onSelect: (id: number) => void selected.push(id),
      openMenuId: undefined,
      onMenu: () => {},
      draftMove,
      onCancelDraft: () => void cancelled++
    })
  );
  return { ids, selected, cancelled: () => cancelled };
}

describe('move history lines', () => {
  test('the main line is numbered by move and a side line sits in its own group', () => {
    const { ids, selected } = show();
    assert.equal(document.body.textContent, '1.e4e51…c52.Nc32.Nf3');
    const [variation] = screen.getAllByRole('group', { name: 'Variation' });
    assert.equal(variation!.textContent, '1…c52.Nc3');
    assert.deepEqual(
      screen
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
      ['Played e4', 'Played e5', 'Played c5', 'Played Nc3', 'Played Nf3']
    );
    user.click(screen.getByRole('button', { name: 'Played c5' }));
    user.click(screen.getByRole('button', { name: 'Played Nf3' }));
    assert.deepEqual(selected, [ids.c5, ids.nf3]);
    assert.equal(screen.queryByRole('group', { name: 'New variation' }), null);
  });

  test('a new variation waits beside the move it replaces and can be cancelled', () => {
    const { cancelled } = show(branchedGame().e5);
    const draft = screen.getByRole('group', { name: 'New variation' });
    assert.equal(draft.textContent, '1…Play a move to start this line');
    assert.equal(
      document.body.textContent,
      '1.e4e51…c52.Nc31…Play a move to start this line2.Nf3'
    );
    user.click(screen.getByRole('button', { name: 'Cancel new variation' }));
    assert.equal(cancelled(), 1);
  });

  test('a side line repeats the number only after an interruption', () => {
    const { tree: game, c5, nc3 } = branchedGame();
    let tree = playEditor(game, [1, 3], [2, 3]);
    tree = playEditor(tree, [6, 3], [4, 3]);
    tree = playEditor(tree, [3, 2], [4, 3]);
    tree = playEditor(selectAnalysisNode(tree, c5), [6, 5], [4, 5]);
    tree = playEditor(selectAnalysisNode(tree, nc3), [1, 4], [2, 4]);
    tree = playEditor(tree, [6, 6], [5, 6]);
    show(undefined, tree);
    assert.deepEqual(
      screen
        .getAllByRole('group', { name: 'Variation' })
        .map((group) => group.textContent),
      ['1…c52.Nc32.f42…d62…e63.g33.d4cxd4', '2.f4', '2…e63.g3']
    );
  });

  test('an edit inside a side line stands without a number', () => {
    const { tree: game, nc3 } = branchedGame();
    const { position } = game.nodes[nc3]!;
    let tree = appendAnalysisPosition(
      selectAnalysisNode(game, nc3),
      { ...position, board: setBoardCell(position.board, 4, 7, 'Q') },
      { kind: 'edit', text: '+Qh4', description: 'Added a queen' }
    );
    tree = playEditor(tree, [1, 3], [2, 3]);
    show(undefined, tree);
    const [variation] = screen.getAllByRole('group', { name: 'Variation' });
    assert.equal(variation!.textContent, '1…c52.Nc3+Qh42…d6');
  });
});
