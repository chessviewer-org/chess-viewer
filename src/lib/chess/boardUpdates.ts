import type { PositionContext } from 'problemist/fairy';

import type { BoardCell, ChessBoard } from '@/lib/types';

export const cellAt = (
  board: ChessBoard,
  row: number,
  col: number
): BoardCell => board[row]?.[col] ?? '';

/** Preserve every unaffected rank so board rendering can skip it. */
export function setBoardCell(
  board: ChessBoard,
  row: number,
  col: number,
  piece: BoardCell
): ChessBoard {
  const rank = board[row];
  if (rank?.[col] === undefined || rank[col] === piece) return board;
  const next = board.slice();
  const nextRank = rank.slice();
  nextRank[col] = piece;
  next[row] = nextRank;
  return next;
}

export function moveBoardCell(
  board: ChessBoard,
  fromRow: number,
  fromCol: number,
  toRow: number,
  toCol: number
): ChessBoard {
  const piece = cellAt(board, fromRow, fromCol);
  if (
    !piece ||
    board[toRow]?.[toCol] === undefined ||
    (fromRow === toRow && fromCol === toCol)
  )
    return board;
  return setBoardCell(
    setBoardCell(board, fromRow, fromCol, ''),
    toRow,
    toCol,
    piece
  );
}

function ranksEqual(
  a: readonly BoardCell[],
  b: readonly BoardCell[] | undefined
): boolean {
  return (
    a === b ||
    (a.length === b?.length && a.every((cell, col) => cell === b[col]))
  );
}

export function boardsEqual(a: ChessBoard, b: ChessBoard): boolean {
  return (
    a === b ||
    (a.length === b.length && a.every((rank, row) => ranksEqual(rank, b[row])))
  );
}

export function positionContextsEqual(
  a: PositionContext,
  b: PositionContext
): boolean {
  if (a === b) return true;
  if (a.fenMetadata !== b.fenMetadata || a.language !== b.language)
    return false;
  const { commands } = b;
  if (a.commands === commands) return true;
  if (!a.commands || !commands) return false;
  if (a.commands.length !== commands.length) return false;
  return a.commands.every(({ keyword, value }, index) => {
    const other = commands[index];
    return keyword === other?.keyword && value === other.value;
  });
}
