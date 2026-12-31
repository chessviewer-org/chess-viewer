import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  historyTargets,
  isMainlineNode
} from '@/modules/analysis/tree/navigation';
import { playedGame } from '@/modules/analysis/tree/nodes';
import {
  analysisNodeFen,
  createAnalysisTree,
  nextAnalysisNode,
  selectAnalysisNode,
  syncAnalysisPosition
} from '@/modules/analysis/tree/operations';
import { historyRows } from '@/modules/analysis/tree/presentation';
import { editAnalysisTree } from '@/modules/analysis/tree/treeEdits';

import {
  assertNavigable,
  branchedGame,
  initial,
  playEditor,
  snapshot
} from './analysisFixtures';

describe('analysis tree', () => {
  test('only first children all the way up are the main line', () => {
    const { tree, e4, nf3, c5, nc3 } = branchedGame();
    assert.deepEqual(
      [0, e4, nf3, c5, nc3, 99].map((id) => isMainlineNode(tree, id)),
      [true, true, true, false, false, false]
    );
  });

  test('deleting a move removes its descendants, preserves sibling variation and repairs navigation', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const changed = editAnalysisTree(selectAnalysisNode(tree, nf3), {
      type: 'delete',
      id: e5
    });
    assert.equal(changed.current, e4);
    assert.equal(changed.nodes[e5], undefined);
    assert.equal(changed.nodes[nf3], undefined);
    assert.deepEqual(changed.nodes[e4]!.children, [c5]);
    assert.equal(nextAnalysisNode(changed), c5);
    assert.equal(nextAnalysisNode(selectAnalysisNode(changed, c5)), nc3);
    assert.equal(
      analysisNodeFen(changed.nodes[nc3]!),
      'rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2'
    );
    assert.ok(
      tree.nodes[nf3],
      'the original snapshot remains available for restore'
    );
    assertNavigable(changed);
  });

  test('delete-after keeps the selected move and sibling lines; delete-before makes its exact position the new root', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const trimmed = editAnalysisTree(selectAnalysisNode(tree, nf3), {
      type: 'deleteAfter',
      id: e5
    });
    assert.equal(trimmed.current, e5);
    assert.equal(trimmed.nodes[nf3], undefined);
    assert.ok(trimmed.nodes[c5]);
    assert.ok(trimmed.nodes[nc3]);
    assertNavigable(trimmed);
    const before = editAnalysisTree(tree, { type: 'deleteBefore', id: e4 });
    assert.equal(
      analysisNodeFen(before.nodes[0]!),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
    assert.deepEqual(before.nodes[0]!.children, [e5, c5]);
    assert.equal(before.nodes[e4], undefined);
    assert.equal(before.current, nc3);
    assertNavigable(before);
    const selectedRoot = editAnalysisTree(selectAnalysisNode(tree, e4), {
      type: 'deleteBefore',
      id: e4
    });
    assert.equal(selectedRoot.current, 0);
    assertNavigable(selectedRoot);
  });

  test('annotations and promoting a variation preserve positions, continuations and engine move payloads', () => {
    const { tree, e4, e5, c5, nc3 } = branchedGame();
    const originalFen = analysisNodeFen(tree.nodes[c5]!);
    for (const annotation of ['!', '?', '!!', '??', '!?', '?!'] as const) {
      const changed = editAnalysisTree(tree, {
        type: 'annotate',
        id: c5,
        annotation
      });
      assert.equal(changed.nodes[c5]!.annotation, annotation);
      assert.equal(analysisNodeFen(changed.nodes[c5]!), originalFen);
      assert.equal(changed.nodes[c5]!.note.move, tree.nodes[c5]!.note.move);
      assert.deepEqual(changed.nodes[c5]!.children, [nc3]);
      assert.equal(tree.nodes[c5]!.annotation, undefined);
      assert.equal(
        editAnalysisTree(changed, { type: 'annotate', id: c5 }).nodes[c5]!
          .annotation,
        undefined
      );
    }
    const promoted = editAnalysisTree(tree, { type: 'promote', id: c5 });
    assert.deepEqual(promoted.nodes[e4]!.children, [c5, e5]);
    assert.equal(analysisNodeFen(promoted.nodes[c5]!), originalFen);
    assertNavigable(promoted);
    assert.equal(editAnalysisTree(tree, { type: 'delete', id: 0 }), tree);
    assert.equal(editAnalysisTree(tree, { type: 'delete', id: 999 }), tree);
    assert.equal(
      editAnalysisTree(tree, { type: 'annotate', id: 0, annotation: '?' }),
      tree
    );
  });

  test('notation pairs white and black moves on numbered rows, with illegal edits between the actual turns', () => {
    let tree = createAnalysisTree(initial());
    for (const [from, to] of [
      [
        [6, 3],
        [4, 3]
      ],
      [
        [1, 3],
        [3, 3]
      ],
      [
        [7, 1],
        [5, 2]
      ],
      [
        [0, 1],
        [2, 2]
      ]
    ] as [[number, number], [number, number]][])
      tree = playEditor(tree, from, to);
    const compact = (history: typeof tree) => {
      const { root, tree: game } = playedGame(history);
      return historyRows(game, game.nodes[root]!.children[0]!).map((row) =>
        row.kind === 'moves'
          ? {
              number: row.number,
              first: row.first?.note.text,
              second: row.second?.note.text
            }
          : row.kind
      );
    };
    assert.deepEqual(compact(tree), [
      { number: 1, first: 'd4', second: 'd5' },
      { number: 2, first: 'Nc3', second: 'Nc6' }
    ]);
    tree = createAnalysisTree(initial());
    for (const [from, to] of [
      [
        [6, 3],
        [4, 3]
      ],
      [
        [1, 3],
        [3, 3]
      ],
      [
        [4, 3],
        [5, 3]
      ],
      [
        [7, 1],
        [5, 2]
      ],
      [
        [6, 4],
        [4, 4]
      ],
      [
        [1, 4],
        [3, 4]
      ]
    ] as [[number, number], [number, number]][])
      tree = playEditor(tree, from, to);
    assert.deepEqual(compact(tree), [
      { number: 2, first: undefined, second: 'e5' }
    ]);
  });

  test('notation interrupts after the main move for alternatives and then continues the main line, as Lila does', () => {
    const { tree, c5 } = branchedGame();
    const rows = historyRows(tree, tree.nodes[0]!.children[0]!);
    const moveRow = (index: number) => {
      const row = rows[index]!;
      assert.equal(row.kind, 'moves');
      return row;
    };
    assert.equal(moveRow(0).second!.note.text, 'e5');
    assert.deepEqual(rows[1], { kind: 'branch', start: c5 });
    assert.equal(moveRow(2).first!.note.text, 'Nf3');
  });

  test('analysis next/end follow the main line while nested promotion makes the full selected path main', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const atFork = selectAnalysisNode(tree, e4);
    const playedEnd = (history: typeof tree) => {
      const start = selectAnalysisNode(history, 0);
      return historyTargets(start, playedGame(start)).end;
    };
    assert.equal(
      historyTargets(atFork, playedGame(atFork)).next,
      e5,
      'last visited side line must not replace the main continuation'
    );
    assert.equal(
      playedEnd(selectAnalysisNode(tree, nc3)),
      nf3,
      'End returns to the end of the main line from a side line'
    );
    let nested = playEditor(selectAnalysisNode(tree, c5), [6, 3], [4, 3]);
    const d4 = nested.current;
    nested = editAnalysisTree(nested, { type: 'promote', id: d4 });
    assert.equal(nested.nodes[e4]!.children[0], c5);
    assert.equal(nested.nodes[c5]!.children[0], d4);
    assert.equal(playedEnd(nested), d4);
    assert.ok(nested.nodes[nc3]);
    assert.ok(nested.nodes[nf3]);
    assertNavigable(nested);
  });

  test('a hydrated URL position becomes the real root before play, while later position edits preserve the played tree', () => {
    const linked = snapshot('7k/5K2/6Q1/8/8/8/8/8 w - - 0 1');
    const initialized = syncAnalysisPosition(
      createAnalysisTree(initial()),
      linked
    );
    assert.equal(initialized.current, 0);
    assert.equal(initialized.nextId, 1);
    assert.equal(
      analysisNodeFen(initialized.nodes[0]!),
      '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1'
    );
    assert.deepEqual(initialized.nodes[0]!.children, []);
    let played = playEditor(createAnalysisTree(initial()), [6, 4], [4, 4]);
    const e4 = played.current;
    played = syncAnalysisPosition(played, linked);
    assert.equal(played.nodes[played.current]!.parent, e4);
    assert.equal(played.nodes[e4]!.note.text, 'e4');
    const verified = syncAnalysisPosition(
      createAnalysisTree(initial()),
      linked,
      {
        kind: 'move',
        text: 'native',
        description: 'Verified native move'
      }
    );
    assert.equal(
      verified.nodes[verified.current]!.parent,
      0,
      'verified moves cannot replace the starting position'
    );
  });
});
