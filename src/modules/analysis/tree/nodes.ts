import type { AnalysisNode, AnalysisTree } from './model';

type Nodes = Pick<AnalysisTree, 'nodes'>;

export function nodeAt({ nodes }: Nodes, id: number): AnalysisNode {
  const node = nodes[id];
  if (!node) throw new RangeError(`The analysis tree has no position ${id}`);
  return node;
}

export const currentNode = (tree: AnalysisTree): AnalysisNode =>
  nodeAt(tree, tree.current);

export const parentNode = (
  tree: Nodes,
  { parent }: AnalysisNode
): AnalysisNode | undefined =>
  parent === null ? undefined : nodeAt(tree, parent);

export function lineFrom(tree: Nodes, start: number): AnalysisNode[] {
  const line: AnalysisNode[] = [];
  let id: number | undefined = start;
  while (id !== undefined) {
    const node: AnalysisNode = nodeAt(tree, id);
    line.push(node);
    id = node.children[0];
  }
  return line;
}

export function branchesBeside(tree: Nodes, node: AnalysisNode): number[] {
  const [first, ...others] = parentNode(tree, node)?.children ?? [];
  return first === node.id ? others : [];
}

export interface PlayedGame {
  root: number;
  tree: AnalysisTree;
}

export function playedGame(tree: AnalysisTree): PlayedGame {
  let root = currentNode(tree);
  for (
    let parent = parentNode(tree, root);
    parent && root.note.kind === 'move';
    parent = parentNode(tree, root)
  )
    root = parent;
  const nodes: AnalysisTree['nodes'] = {};
  const pending = [{ ...root, parent: null as number | null }];
  for (const node of pending) {
    const moves = node.children
      .map((id) => nodeAt(tree, id))
      .filter(({ note }) => note.kind === 'move');
    nodes[node.id] = { ...node, children: moves.map(({ id }) => id) };
    pending.push(...moves);
  }
  return { root: root.id, tree: { ...tree, nodes } };
}

export function movesPlayed(
  tree: AnalysisTree
): Array<[before: AnalysisNode, after: AnalysisNode]> {
  const moves: Array<[AnalysisNode, AnalysisNode]> = [];
  let node = currentNode(tree);
  let before = parentNode(tree, node);
  while (before && node.note.kind === 'move') {
    moves.unshift([before, node]);
    node = before;
    before = parentNode(tree, node);
  }
  return moves;
}
