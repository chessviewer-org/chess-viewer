import type { AnalysisNode, AnalysisTree } from './model';

/** Analysis controls follow the first child, independent of editor undo/redo history. */
export const nextLineNode = (tree: AnalysisTree): number | undefined =>
  tree.nodes[tree.current]!.children[0];

export const variationStartNode = (tree: AnalysisTree, id: number): number =>
  tree.nodes[id]?.parent ?? id;

export function mainlineEndNode(tree: AnalysisTree): number {
  let id = 0;
  while (tree.nodes[id]!.children[0] !== undefined)
    id = tree.nodes[id]!.children[0]!;
  return id;
}

export function isMainlineNode(tree: AnalysisTree, id: number): boolean {
  const first = tree.nodes[id];
  if (!first) return false;
  let node: AnalysisNode = first;
  while (node.parent !== null) {
    const parent: AnalysisNode = tree.nodes[node.parent]!;
    if (parent.children[0] !== node.id) return false;
    node = parent;
  }
  return true;
}
