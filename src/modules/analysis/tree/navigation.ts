import type { AnalysisTree } from './model';
import { currentNode, lineFrom, parentNode, type PlayedGame } from './nodes';
import { nextAnalysisNode } from './operations';

export const variationStartNode = (tree: AnalysisTree, id: number): number =>
  tree.nodes[id]?.parent ?? id;

export type HistoryStep = 'start' | 'previous' | 'next' | 'end';

export function historyTargets(
  history: AnalysisTree,
  { root, tree }: PlayedGame
): Record<HistoryStep, number | undefined> {
  const { current } = history;
  const end = lineFrom(tree, root).at(-1)?.id;
  return {
    start: current === root ? undefined : root,
    previous: currentNode(history).parent ?? undefined,
    next: currentNode(tree).children[0] ?? nextAnalysisNode(history),
    end: current === end ? undefined : end
  };
}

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
