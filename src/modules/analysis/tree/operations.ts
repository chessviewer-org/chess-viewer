import { positionContext, serializePosition } from 'problemist/fairy';

import { boardsEqual, positionContextsEqual } from '@/lib/chess/boardUpdates';
import type { PreviewMove } from '@/lib/engines/core/types';

import { limitAnalysisTree } from './limit';
import type {
  AnalysisNode,
  AnalysisTree,
  BoardSnapshot,
  MoveNote
} from './model';
import { currentNode, nodeAt, parentNode } from './nodes';
import { describePositionEdit } from './notes';

export function createAnalysisTree(position: BoardSnapshot): AnalysisTree {
  return {
    nodes: {
      0: {
        id: 0,
        parent: null,
        children: [],
        position,
        note: {
          kind: 'position',
          text: 'Start',
          description: 'Starting position'
        }
      }
    },
    current: 0,
    nextId: 1,
    preferred: {}
  };
}

function samePosition(a: BoardSnapshot, b: BoardSnapshot): boolean {
  return (
    boardsEqual(a.board, b.board) &&
    positionContextsEqual(a.metadata, b.metadata)
  );
}

export function selectAnalysisNode(
  tree: AnalysisTree,
  id: number
): AnalysisTree {
  let node = tree.nodes[id];
  if (!node || id === tree.current) return tree;
  const preferred = { ...tree.preferred };
  for (
    let parent = parentNode(tree, node);
    parent;
    parent = parentNode(tree, node)
  ) {
    preferred[parent.id] = node.id;
    node = parent;
  }
  return { ...tree, current: id, preferred };
}

export function appendAnalysisPosition(
  tree: AnalysisTree,
  position: BoardSnapshot,
  note?: MoveNote
): AnalysisTree {
  const parent = currentNode(tree);
  if (samePosition(parent.position, position)) return tree;
  const existing = parent.children.find((id) =>
    samePosition(nodeAt(tree, id).position, position)
  );
  if (existing !== undefined) return selectAnalysisNode(tree, existing);
  const id = tree.nextId;
  return limitAnalysisTree({
    nodes: {
      ...tree.nodes,
      [parent.id]: { ...parent, children: [...parent.children, id] },
      [id]: {
        id,
        parent: parent.id,
        children: [],
        position,
        note:
          note ?? describePositionEdit(parent.position.board, position.board)
      }
    },
    current: id,
    nextId: id + 1,
    preferred: { ...tree.preferred, [parent.id]: id }
  });
}

/** URL/storage hydration supplies the root before play, rather than a fake first edit. */
export function syncAnalysisPosition(
  tree: AnalysisTree,
  position: BoardSnapshot,
  note?: MoveNote
): AnalysisTree {
  if (samePosition(currentNode(tree).position, position)) return tree;
  if (tree.nextId === 1 && !note) return createAnalysisTree(position);
  return appendAnalysisPosition(tree, position, note);
}

export function nextAnalysisNode(tree: AnalysisTree): number | undefined {
  const node = currentNode(tree);
  return tree.preferred[node.id] ?? node.children[0];
}

/** Play only the PV prefix through the clicked ply, as Lila playUciList does. */
export function playAnalysisLine(
  tree: AnalysisTree,
  moves: readonly PreviewMove[],
  selectedIndex: number
): AnalysisTree {
  if (!moves[selectedIndex]) return tree;
  let next = tree;
  for (const move of moves.slice(0, selectedIndex + 1)) {
    const metadata = move.fen
      ? positionContext(move.fen)
      : currentNode(next).position.metadata;
    next = appendAnalysisPosition(
      next,
      { board: move.board, metadata },
      {
        kind: 'move',
        text: move.text,
        description: `Analysis move: ${move.text}`,
        move
      }
    );
  }
  return next;
}

export const analysisNodeFen = (node: AnalysisNode): string =>
  serializePosition(node.position.board, node.position.metadata);

export { editAnalysisTree, type HistoryAction } from './treeEdits';
