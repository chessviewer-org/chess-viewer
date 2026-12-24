import type { PositionContext } from 'problemist/fairy';

import type { BoardCell, ChessBoard } from '@/lib/types';

function hasSquare(board: ChessBoard, row: number, col: number): boolean {
  return board[row]?.[col] !== undefined;
}

/** Preserve every unaffected rank so board rendering can skip it. */
export function setBoardCell(
  board: ChessBoard,
  row: number,
  col: number,
  piece: BoardCell
): ChessBoard {
  if (!hasSquare(board, row, col) || board[row]![col] === piece) return board;
  const next = board.slice();
  const rank = board[row]!.slice();
  rank[col] = piece;
  next[row] = rank;
  return next;
}

export function moveBoardCell(
  board: ChessBoard,
  fromRow: number,
  fromCol: number,
  toRow: number,
  toCol: number
): ChessBoard {
  if (
    !hasSquare(board, fromRow, fromCol) ||
    !hasSquare(board, toRow, toCol) ||
    (fromRow === toRow && fromCol === toCol)
  )
    return board;
  const piece = board[fromRow]![fromCol];
  if (!piece) return board;
  const next = board.slice();
  const fromRank = board[fromRow]!.slice();
  const toRank = fromRow === toRow ? fromRank : board[toRow]!.slice();
  fromRank[fromCol] = '';
  toRank[toCol] = piece;
  next[fromRow] = fromRank;
  next[toRow] = toRank;
  return next;
}

function ranksEqual(a: readonly BoardCell[], b: readonly BoardCell[]): boolean {
  return a.length === b.length && a.every((cell, col) => cell === b[col]);
}

export function boardsEqual(a: ChessBoard, b: ChessBoard): boolean {
  return (
    a === b ||
    (a.length === b.length &&
      a.every((rank, row) => rank === b[row] || ranksEqual(rank, b[row]!)))
  );
}

export function positionContextsEqual(
  a: PositionContext,
  b: PositionContext
): boolean {
  if (a === b) return true;
  if (a.fenMetadata !== b.fenMetadata || a.language !== b.language)
    return false;
  if (a.commands === b.commands) return true;
  if (!a.commands || !b.commands) return false;
  if (a.commands.length !== b.commands.length) return false;
  return a.commands.every((command, index) => {
    const other = b.commands![index]!;
    return command.keyword === other.keyword && command.value === other.value;
  });
}
