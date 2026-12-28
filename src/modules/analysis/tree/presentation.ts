import type { AnalysisNode, AnalysisTree } from './model';
import { branchesBeside, lineFrom, parentNode } from './nodes';

type HistoryRow =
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
  let origin = parentNode(tree, node) ?? node;
  let nativePlies = 0;
  if (!node.note.move?.fen) {
    for (
      let parent = parentNode(tree, origin);
      parent && origin.note.kind !== 'position' && !origin.note.move?.fen;
      parent = parentNode(tree, origin)
    ) {
      if (origin.note.kind === 'move') nativePlies++;
      origin = parent;
    }
  }
  const [side, , , , fullmove] =
    origin.position.metadata.fenMetadata.split(' ');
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
  const node = move === undefined ? undefined : tree.nodes[move];
  return node && parentNode(tree, node)?.children[0];
}

export function historyRows(
  tree: AnalysisTree,
  start: number,
  draftMove?: number
): HistoryRow[] {
  const anchor = draftAnchor(tree, draftMove);
  const rows: HistoryRow[] = [];
  let canPair = false;
  for (const node of lineFrom(tree, start)) {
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
    for (const branch of branchesBeside(tree, node)) {
      rows.push({ kind: 'branch', start: branch });
      canPair = false;
    }
    if (node.id === anchor && draftMove !== undefined) {
      rows.push({ kind: 'draft', move: draftMove });
      canPair = false;
    }
  }
  return rows;
}
