import type { AnalysisTree } from './model';
import { editAnalysisTree } from './treeEdits';

export const MAX_TREE_POSITIONS = 1000;

function currentPath(tree: AnalysisTree): Set<number> {
  const path = new Set<number>();
  let id: number | null = tree.current;
  while (id !== null) {
    path.add(id);
    id = tree.nodes[id]!.parent;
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
    next = editAnalysisTree(
      next,
      leaf === undefined
        ? { type: 'deleteBefore', id: next.nodes[0]!.children[0]! }
        : { type: 'delete', id: leaf }
    );
  }
  return next;
}
