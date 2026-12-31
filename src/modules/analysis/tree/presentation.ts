import type { AnalysisNode, AnalysisTree } from './model';
import {
  branchesBeside,
  currentNode,
  lineFrom,
  nodeAt,
  parentNode
} from './nodes';
import { leadingSide, moverOf, opposite, type Side, sideToMove } from './turns';

type HistoryRow =
  | {
      kind: 'moves';
      number: number;
      first?: AnalysisNode;
      second?: AnalysisNode;
    }
  | { kind: 'branch'; start: number }
  | { kind: 'draft'; move: number };

interface Turn {
  number: number;
  slot: 'first' | 'second';
}

const startNumber = ({ fenMetadata }: AnalysisNode['position']['metadata']) =>
  Number(fenMetadata.split(' ')[4] ?? 1);

const numberedTrees = new WeakMap<
  AnalysisTree['nodes'],
  ReadonlyMap<number, Turn>
>();

function numberMoves(tree: AnalysisTree): ReadonlyMap<number, Turn> {
  const turns = new Map<number, Turn>();
  const movers = new Map<number, Side>();
  const pending = Object.values(tree.nodes).filter(
    ({ parent }) => parent === null
  );
  for (const node of pending) {
    pending.push(...node.children.map((id) => nodeAt(tree, id)));
    const parent = parentNode(tree, node);
    if (!parent || node.note.kind !== 'move') continue;
    const { board, metadata } = parent.position;
    const last = movers.get(parent.id);
    const mover =
      moverOf(board, node.note.move) ??
      (last ? opposite(last) : sideToMove(metadata));
    const slot = mover === leadingSide(metadata) ? 'first' : 'second';
    const previous = turns.get(parent.id);
    movers.set(node.id, mover);
    turns.set(node.id, {
      slot,
      number: previous
        ? previous.number +
          (slot === 'second' && previous.slot === 'first' ? 0 : 1)
        : startNumber(metadata)
    });
  }
  return turns;
}

export function turnBefore(tree: AnalysisTree, node: AnalysisNode): Turn {
  let turns = numberedTrees.get(tree.nodes);
  if (!turns) {
    turns = numberMoves(tree);
    numberedTrees.set(tree.nodes, turns);
  }
  return turns.get(node.id) ?? { number: 1, slot: 'first' };
}

export function nextNumber(tree: AnalysisTree, turn?: Side): number {
  const node = currentNode(tree);
  const { metadata } = node.position;
  if (node.note.kind !== 'move') return startNumber(metadata);
  const { number } = turnBefore(tree, node);
  return turn && turn !== leadingSide(metadata) ? number : number + 1;
}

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
  for (const node of lineFrom(tree, start)) {
    const { slot, number } = turnBefore(tree, node);
    const previous = rows.at(-1);
    if (
      slot === 'second' &&
      previous?.kind === 'moves' &&
      previous.number === number &&
      previous.first &&
      !previous.second
    )
      previous.second = node;
    else rows.push({ kind: 'moves', number, [slot]: node });
    for (const branch of branchesBeside(tree, node))
      rows.push({ kind: 'branch', start: branch });
    if (node.id === anchor && draftMove !== undefined)
      rows.push({ kind: 'draft', move: draftMove });
  }
  return rows;
}
