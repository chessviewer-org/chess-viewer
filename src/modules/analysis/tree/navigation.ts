import type { AnalysisTree } from './model';
import { currentNode, lineFrom, parentNode } from './nodes';

/** Analysis controls follow the first child, independent of editor undo/redo history. */
export const nextLineNode = (tree: AnalysisTree): number | undefined =>
  currentNode(tree).children[0];

export const variationStartNode = (tree: AnalysisTree, id: number): number =>
  tree.nodes[id]?.parent ?? id;

export const mainlineEndNode = (tree: AnalysisTree): number =>
  lineFrom(tree, 0).at(-1)?.id ?? 0;

export function isMainlineNode(tree: AnalysisTree, id: number): boolean {
  let node = tree.nodes[id];
  if (!node) return false;
  for (
    let parent = parentNode(tree, node);
    parent;
    parent = parentNode(tree, node)
  ) {
    if (parent.children[0] !== node.id) return false;
    node = parent;
  }
  return true;
}
