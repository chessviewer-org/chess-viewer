import { parseFEN, positionContext, validateFEN } from '@/lib/chess/fenParser';
import type { PreviewMove } from '@/lib/engines/core/types';
import { logger } from '@/lib/platform/logger';
import type { BoardCell } from '@/lib/types';
import { analysisBoardMove } from '@/modules/analysis/tree/editorMoves';
import type { BoardSnapshot, MoveNote } from '@/modules/analysis/tree/model';
import { describePiecePlacement } from '@/modules/analysis/tree/notes';
import { setBoardCell } from '@/modules/board/boardUpdates';

export const EMPTY_METADATA = { fenMetadata: 'w - - 0 1' };

export function positionOf(fen: string): BoardSnapshot | null {
  try {
    if (fen && validateFEN(fen))
      return { board: parseFEN(fen), metadata: positionContext(fen) };
  } catch (err) {
    logger.error('Invalid initial FEN:', err);
  }
  return null;
}

export interface DropOutcome {
  position: BoardSnapshot;
  note: MoveNote | undefined;
  preview: PreviewMove | undefined;
}

export function resolveDrop(
  current: BoardSnapshot,
  piece: BoardCell,
  from: [number | undefined, number | undefined],
  to: [number, number],
  isFromPalette: boolean
): DropOutcome | null {
  const { board, metadata } = current;
  const [fromRow, fromCol] = from;
  const [toRow, toCol] = to;
  if (
    isFromPalette
      ? board[toRow]?.[toCol] === piece
      : fromRow === toRow && fromCol === toCol
  )
    return null;

  if (!isFromPalette && fromRow !== undefined && fromCol !== undefined) {
    const result = analysisBoardMove(current, [fromRow, fromCol], to);
    return result
      ? {
          position: result.position,
          note: result.note,
          preview: result.preview
        }
      : null;
  }

  const next = setBoardCell(board, toRow, toCol, piece);
  return next === board
    ? null
    : {
        position: { board: next, metadata },
        note: describePiecePlacement(board, toRow, toCol, piece),
        preview: undefined
      };
}

export function removeAt(
  current: BoardSnapshot,
  row: number,
  col: number
): DropOutcome | null {
  const { board, metadata } = current;
  if (!board[row]?.[col]) return null;
  return {
    position: { board: setBoardCell(board, row, col, ''), metadata },
    note: describePiecePlacement(board, row, col, ''),
    preview: undefined
  };
}
