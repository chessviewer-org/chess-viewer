import type { AnalysisTree, MoveAnnotation } from './model';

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
  while (pending.length > 0) {
    const id = pending.pop()!;
    const node = tree.nodes[id]!;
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
      ...tree.nodes[0]!,
      position: node.position,
      children: node.children
    };
    for (const child of node.children)
      nodes[child] = { ...nodes[child]!, parent: 0 };
    return reachableTree({
      ...tree,
      nodes,
      current: tree.current === node.id ? 0 : tree.current,
      preferred: {
        ...tree.preferred,
        ...(tree.preferred[node.id] === undefined
          ? {}
          : { 0: tree.preferred[node.id]! })
      }
    });
  }
  if (action.type === 'deleteAfter') {
    if (node.children.length === 0) return tree;
    nodes[node.id] = { ...node, children: [] };
    let current = tree.current;
    while (current !== node.id && nodes[current]?.parent !== null) {
      current = nodes[current]!.parent!;
    }
    return reachableTree({
      ...tree,
      nodes,
      current: current === node.id ? node.id : tree.current
    });
  }
  if (node.parent === null) return tree;
  const parent = nodes[node.parent]!;
  if (action.type === 'promote') {
    let current = node;
    let changed = false;
    while (current.parent !== null) {
      const ancestor = nodes[current.parent]!;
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
  let current = tree.current;
  while (current !== node.id && nodes[current]?.parent !== null)
    current = nodes[current]!.parent!;
  return reachableTree({
    ...tree,
    nodes,
    current: current === node.id ? parent.id : tree.current
  });
}
