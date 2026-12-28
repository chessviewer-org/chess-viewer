import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { AnalysisNode, AnalysisTree } from '@/modules/analysis/tree/model';
import {
  branchesBeside,
  currentNode,
  lineFrom,
  nodeAt,
  parentNode
} from '@/modules/analysis/tree/nodes';
import { createAnalysisTree } from '@/modules/analysis/tree/operations';
import { editAnalysisTree } from '@/modules/analysis/tree/treeEdits';

const start = createAnalysisTree({
  board: [],
  metadata: { fenMetadata: 'w - - 0 1' }
});
const node = (
  id: number,
  parent: number | null,
  children: number[]
): AnalysisNode => ({ ...nodeAt(start, 0), id, parent, children });
const tree: AnalysisTree = {
  ...start,
  nodes: {
    0: node(0, null, [1, 2, 3]),
    1: node(1, 0, [4]),
    2: node(2, 0, []),
    3: node(3, 0, []),
    4: node(4, 1, [])
  },
  current: 4,
  nextId: 5
};

describe('the positions of an analysis tree', () => {
  test('are read by their id', () => {
    assert.equal(nodeAt(tree, 2), tree.nodes[2]);
    assert.equal(currentNode(tree), tree.nodes[4]);
  });

  test('name the missing id instead of failing later', () => {
    assert.throws(() => nodeAt(tree, 9), {
      name: 'RangeError',
      message: 'The analysis tree has no position 9'
    });
    assert.throws(() => currentNode({ ...tree, current: 7 }), {
      name: 'RangeError',
      message: 'The analysis tree has no position 7'
    });
  });

  test('know their parent, and the start has none', () => {
    assert.equal(parentNode(tree, nodeAt(tree, 4)), tree.nodes[1]);
    assert.equal(parentNode(tree, nodeAt(tree, 1)), tree.nodes[0]);
    assert.equal(parentNode(tree, nodeAt(tree, 0)), undefined);
  });

  test('form a line along the first child', () => {
    const ids = (from: number) => lineFrom(tree, from).map(({ id }) => id);
    assert.deepEqual(ids(0), [0, 1, 4]);
    assert.deepEqual(ids(1), [1, 4]);
    assert.deepEqual(ids(2), [2]);
  });

  test('show the variations only beside the first child', () => {
    const beside = (id: number) => branchesBeside(tree, nodeAt(tree, id));
    assert.deepEqual(beside(1), [2, 3]);
    assert.deepEqual(beside(2), []);
    assert.deepEqual(beside(4), []);
    assert.deepEqual(beside(0), []);
  });
});

describe('editing keeps the chosen continuation', () => {
  const chosen: AnalysisTree = {
    ...tree,
    nodes: {
      0: node(0, null, [1]),
      1: node(1, 0, [2, 3]),
      2: node(2, 1, []),
      3: node(3, 1, [])
    },
    current: 1,
    preferred: { 0: 1, 1: 3 }
  };

  test('when its position becomes the new start', () => {
    const next = editAnalysisTree(chosen, { type: 'deleteBefore', id: 1 });
    assert.deepEqual(next.preferred, { 0: 3 });
    assert.deepEqual(next.nodes[0]?.children, [2, 3]);
    assert.equal(next.current, 0);
  });

  test('and leaves a line that is already the main one alone', () => {
    const promote = (id: number) =>
      editAnalysisTree(chosen, { type: 'promote', id });
    assert.equal(promote(2), chosen);
    assert.deepEqual(promote(3).nodes[1]?.children, [3, 2]);
  });
});
