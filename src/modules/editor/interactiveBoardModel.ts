import { parseFEN, positionContext, validateFEN } from 'problemist/fairy';

import { setBoardCell } from '@/lib/chess/boardUpdates';
import type { PreviewMove } from '@/lib/engines/core/types';
import type { BoardCell } from '@/lib/types';
import { analysisBoardMove } from '@/modules/analysis/tree/editorMoves';
import type { BoardSnapshot, MoveNote } from '@/modules/analysis/tree/model';
import { describePiecePlacement } from '@/modules/analysis/tree/notes';

export const EMPTY_METADATA = { fenMetadata: 'w - - 0 1' };

export function positionOf(fen: string): BoardSnapshot | null {
  return validateFEN(fen)
    ? { board: parseFEN(fen), metadata: positionContext(fen) }
    : null;
}

interface DropOutcome {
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
  if (!isFromPalette && fromRow !== undefined && fromCol !== undefined)
    return analysisBoardMove(current, [fromRow, fromCol], to);

  const [toRow, toCol] = to;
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
