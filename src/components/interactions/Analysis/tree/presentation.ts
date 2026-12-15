import type { AnalysisNode, AnalysisTree } from './model';

export type HistoryRow =
  | {
      kind: 'moves';
      number: number;
      white?: AnalysisNode;
      black?: AnalysisNode;
    }
  | { kind: 'edit'; node: AnalysisNode }
  | { kind: 'branch'; start: number }
  | { kind: 'draft'; move: number };

export function turnBefore(tree: AnalysisTree, node: AnalysisNode) {
  let parent = tree.nodes[node.parent!]!;
  let nativePlies = 0;
  if (!node.note.move?.fen) {
    while (
      parent.parent !== null &&
      parent.note.kind !== 'position' &&
      !parent.note.move?.fen
    ) {
      if (parent.note.kind === 'move') nativePlies++;
      parent = tree.nodes[parent.parent]!;
    }
  }
  const [side, , , , fullmove] =
    parent.position.metadata.fenMetadata.split(' ');
  const ply = (side === 'b' ? 1 : 0) + nativePlies;
  return {
    side: ply % 2 ? ('black' as const) : ('white' as const),
    number: Number(fullmove ?? 1) + Math.floor(ply / 2)
  };
}

/** One numbered row per move pair; edits and forks interrupt, but never consume a turn. */
export function draftAnchor(
  tree: AnalysisTree,
  move: number | undefined
): number | undefined {
  if (move === undefined) return undefined;
  const parent = tree.nodes[move]?.parent;
  return parent === null || parent === undefined
    ? undefined
    : tree.nodes[parent]!.children[0];
}

export function historyRows(
  tree: AnalysisTree,
  start: number,
  draftMove?: number
): HistoryRow[] {
  const anchor = draftAnchor(tree, draftMove);
  const rows: HistoryRow[] = [];
  let id: number | undefined = start;
  let canPair = false;
  while (id !== undefined) {
    const node: AnalysisNode = tree.nodes[id]!;
    const parent = tree.nodes[node.parent!]!;
    if (node.note.kind !== 'move') canPair = false;
    if (node.note.kind === 'edit') rows.push({ kind: 'edit', node });
    else if (node.note.kind === 'move') {
      const { side, number } = turnBefore(tree, node);
      const previous = rows.at(-1);
      if (
        side === 'black' &&
        canPair &&
        previous?.kind === 'moves' &&
        previous.number === number &&
        previous.white &&
        !previous.black
      )
        previous.black = node;
      else rows.push({ kind: 'moves', number, [side]: node });
      canPair = side === 'white';
    }
    if (parent.children[0] === id)
      for (const branch of parent.children.slice(1)) {
        rows.push({ kind: 'branch', start: branch });
        canPair = false;
      }
    if (id === anchor && draftMove !== undefined) {
      rows.push({ kind: 'draft', move: draftMove });
      canPair = false;
    }
    id = node.children[0];
  }
  return rows;
}
