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
