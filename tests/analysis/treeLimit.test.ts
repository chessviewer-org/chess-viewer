import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  limitAnalysisTree,
  MAX_TREE_POSITIONS
} from '@/modules/analysis/tree/limit';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree
} from '@/modules/analysis/tree/operations';
import { restoreAnalysisTree } from '@/modules/analysis/tree/storage';

import { assertNavigable, branchedGame, snapshot } from './analysisFixtures';

const fenAt = (move: number) => `8/8/8/8/8/8/8/K6k w - - 0 ${move}`;
const ids = (tree: AnalysisTree) => Object.keys(tree.nodes).map(Number);

function editedTree(edits: number) {
  let tree = createAnalysisTree(snapshot(fenAt(1)));
  for (let edit = 1; edit <= edits; edit++)
    tree = appendAnalysisPosition(tree, snapshot(fenAt(edit + 1)));
  return tree;
}

describe('the size of the move tree', () => {
  test('a tree within the limit is left alone', () => {
    const { tree } = branchedGame();
    assert.equal(limitAnalysisTree(tree, 6), tree);
  });

  test('side lines go first, oldest first, and the current line stays', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const five = limitAnalysisTree(tree, 5);
    assert.deepEqual(ids(five), [0, e4, e5, c5, nc3]);
    assert.equal(five.nodes[nf3], undefined);
    const four = limitAnalysisTree(tree, 4);
    assert.deepEqual(ids(four), [0, e4, c5, nc3]);
    assert.equal(four.current, nc3);
    assertNavigable(four);
  });

  test('a single line loses its start and keeps the current position', () => {
    const { tree, e4, c5, nc3 } = branchedGame();
    const two = limitAnalysisTree(tree, 2);
    assert.deepEqual(ids(two), [0, nc3]);
    assert.equal(two.current, nc3);
    assert.equal(
      analysisNodeFen(two.nodes[0]!),
      analysisNodeFen(tree.nodes[c5]!)
    );
    assert.equal(two.nodes[e4], undefined);
    assertNavigable(two);
  });

  test('editing past the limit keeps the newest positions', () => {
    const full = editedTree(MAX_TREE_POSITIONS - 1);
    assert.equal(analysisNodeFen(full.nodes[0]!), fenAt(1));
    assert.equal(ids(full).length, MAX_TREE_POSITIONS);
    const next = appendAnalysisPosition(
      full,
      snapshot(fenAt(MAX_TREE_POSITIONS + 1))
    );
    assert.equal(ids(next).length, MAX_TREE_POSITIONS);
    assert.equal(analysisNodeFen(next.nodes[0]!), fenAt(2));
    assert.equal(
      analysisNodeFen(next.nodes[next.current]!),
      fenAt(MAX_TREE_POSITIONS + 1)
    );
    assertNavigable(next);
    assert.deepEqual(
      restoreAnalysisTree(JSON.parse(JSON.stringify(next))),
      next
    );
  });
});
