import { moveBoardCell } from '@/components/interactions/Board/boardUpdates';
import { directMoveAnimation } from '@/engines/animation';
import type { PreviewMove } from '@/engines/core/types';
import { boardMove, isOrthodoxBoard } from '@/engines/rules/position';
import { serializePosition } from '@/shared/utils/fenParser';

import type { BoardSnapshot, MoveNote } from './model';
import { describePieceMove } from './notes';

/** Free editing still records legal, in-turn orthodox moves as actual chess moves. */
export function analysisBoardMove(
  position: BoardSnapshot,
  from: [number, number],
  to: [number, number]
): { position: BoardSnapshot; note: MoveNote; preview: PreviewMove } | null {
  const { board, metadata } = position;
  if (!board[from[0]]?.[from[1]] || (from[0] === to[0] && from[1] === to[1]))
    return null;
  const fen = serializePosition(board, metadata);
  const legal = isOrthodoxBoard(board) ? boardMove(fen, board, from, to) : null;
  if (legal && legal !== 'free') {
    const next = {
      board: legal.board,
      metadata: { ...metadata, fenMetadata: legal.fenMetadata }
    };
    const preview: PreviewMove = {
      text: legal.text,
      board: legal.board,
      fen: serializePosition(next.board, next.metadata),
      animation: legal.animation
    };
    return {
      position: next,
      note: {
        kind: 'move',
        text: legal.text,
        description: `Played ${legal.text}`,
        move: preview
      },
      preview
    };
  }
  const next = moveBoardCell(board, ...from, ...to);
  if (next === board) return null;
  const note = describePieceMove(board, from, to);
  const animation = directMoveAnimation(board, from, to);
  return {
    position: { board: next, metadata },
    note,
    preview: {
      text: note.text,
      board: next,
      ...(animation ? { animation } : {})
    }
  };
}
