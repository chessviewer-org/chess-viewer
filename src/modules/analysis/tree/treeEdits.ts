import type { AnalysisNode, AnalysisTree, MoveAnnotation } from './model';
import { currentNode, nodeAt, parentNode } from './nodes';

export type HistoryAction =
  | { type: 'delete'; id: number }
  | { type: 'deleteAfter'; id: number }
  | { type: 'deleteBefore'; id: number }
  | { type: 'promote'; id: number }
  | { type: 'annotate'; id: number; annotation?: MoveAnnotation };

/** Keep only reachable nodes, also repairing preferred navigation after pruning. */
function reachableTree(tree: AnalysisTree): AnalysisTree {
  const nodes: AnalysisTree['nodes'] = {};
  const pending = [0];
  for (const id of pending) {
    const node = nodeAt(tree, id);
    nodes[id] = node;
    pending.push(...node.children);
  }
  const preferred: AnalysisTree['preferred'] = {};
  for (const node of Object.values(nodes)) {
    const child = tree.preferred[node.id];
    if (child !== undefined && node.children.includes(child))
      preferred[node.id] = child;
  }
  return {
    ...tree,
    nodes,
    preferred,
    current: nodes[tree.current] ? tree.current : 0
  };
}

function isCurrentInside(tree: AnalysisTree, branch: number): boolean {
  let node: AnalysisNode | undefined = currentNode(tree);
  while (node && node.id !== branch) node = parentNode(tree, node);
  return node !== undefined;
}

export function editAnalysisTree(
  tree: AnalysisTree,
  action: HistoryAction
): AnalysisTree {
  const node = tree.nodes[action.id];
  if (!node) return tree;
  const nodes = { ...tree.nodes };
  if (action.type === 'annotate') {
    if (node.note.kind !== 'move' || node.annotation === action.annotation)
      return tree;
    const { annotation: _previous, ...plain } = node;
    nodes[node.id] = action.annotation
      ? { ...plain, annotation: action.annotation }
      : plain;
    return { ...tree, nodes };
  }
  if (action.type === 'deleteBefore') {
    if (node.id === 0) return tree;
    // The selected position becomes the new start; its continuations keep exact metadata.
    nodes[0] = {
      ...nodeAt(tree, 0),
      position: node.position,
      children: node.children
    };
    for (const child of node.children)
      nodes[child] = { ...nodeAt(tree, child), parent: 0 };
    const preferred = tree.preferred[node.id];
    return reachableTree({
      ...tree,
      nodes,
      current: tree.current === node.id ? 0 : tree.current,
      preferred: {
        ...tree.preferred,
        ...(preferred === undefined ? {} : { 0: preferred })
      }
    });
  }
  if (action.type === 'deleteAfter') {
    if (node.children.length === 0) return tree;
    nodes[node.id] = { ...node, children: [] };
    return reachableTree({
      ...tree,
      nodes,
      current: isCurrentInside(tree, node.id) ? node.id : tree.current
    });
  }
  const parent = parentNode(tree, node);
  if (!parent) return tree;
  if (action.type === 'promote') {
    let current = node;
    let changed = false;
    for (
      let ancestor: AnalysisNode | undefined = parent;
      ancestor;
      ancestor = parentNode(tree, ancestor)
    ) {
      if (ancestor.children[0] !== current.id) {
        nodes[ancestor.id] = {
          ...ancestor,
          children: [
            current.id,
            ...ancestor.children.filter((id) => id !== current.id)
          ]
        };
        changed = true;
      }
      current = ancestor;
    }
    if (!changed) return tree;
    return { ...tree, nodes };
  }
  nodes[parent.id] = {
    ...parent,
    children: parent.children.filter((id) => id !== node.id)
  };
  return reachableTree({
    ...tree,
    nodes,
    current: isCurrentInside(tree, node.id) ? parent.id : tree.current
  });
}
