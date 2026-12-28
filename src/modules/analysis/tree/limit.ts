import type { AnalysisNode, AnalysisTree } from './model';
import { currentNode, nodeAt, parentNode } from './nodes';
import { editAnalysisTree } from './treeEdits';

export const MAX_TREE_POSITIONS = 1000;

function currentPath(tree: AnalysisTree): Set<number> {
  const path = new Set<number>();
  let node: AnalysisNode | undefined = currentNode(tree);
  while (node) {
    path.add(node.id);
    node = parentNode(tree, node);
  }
  return path;
}

function oldestSideLeaf(
  tree: AnalysisTree,
  path: ReadonlySet<number>
): number | undefined {
  return Object.values(tree.nodes).find(
    ({ id, children }) => children.length === 0 && !path.has(id)
  )?.id;
}

export function limitAnalysisTree(
  tree: AnalysisTree,
  limit = MAX_TREE_POSITIONS
): AnalysisTree {
  const path = currentPath(tree);
  let next = tree;
  for (
    let excess = Object.keys(tree.nodes).length - limit;
    excess > 0;
    excess--
  ) {
    const leaf = oldestSideLeaf(next, path);
    const [first] = nodeAt(next, 0).children;
    if (leaf !== undefined)
      next = editAnalysisTree(next, { type: 'delete', id: leaf });
    else if (first !== undefined)
      next = editAnalysisTree(next, { type: 'deleteBefore', id: first });
  }
  return next;
}
