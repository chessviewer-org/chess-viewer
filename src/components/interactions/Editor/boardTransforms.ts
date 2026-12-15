import {
  fairyCode,
  type FairyColor,
  type FairyPieceType
} from '@/shared/constants/fairyPieces';
import type { BoardCell, ChessBoard } from '@/shared/types';
import { parseCellCode } from '@/shared/utils/boardCells';
import { namedCell, parseNamedCell } from '@/shared/utils/fairyCells';

const OPPOSITE: Record<FairyColor, FairyColor> = { w: 'b', b: 'w', n: 'n' };
const SIZE = 8;

export type MirrorAxis = 'left-right' | 'up-down' | 'a8-h1' | 'a1-h8';
export type Turn = 'left' | 'half' | 'right';
export type ShiftDirection =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right';

const SHIFTS: Record<ShiftDirection, readonly [number, number]> = {
  left: [0, -1],
  right: [0, 1],
  up: [-1, 0],
  down: [1, 0],
  'up-left': [-1, -1],
  'up-right': [-1, 1],
  'down-left': [1, -1],
  'down-right': [1, 1]
};

export function mirrorBoard(board: ChessBoard): ChessBoard {
  return board.map((rank) => [...rank].reverse());
}

export function mirrorBoardUpDown(board: ChessBoard): ChessBoard {
  return [...board].reverse().map((rank) => [...rank]);
}

export function mirrorBoardA8H1(board: ChessBoard): ChessBoard {
  return board.map((rank, row) => rank.map((_, col) => board[col]![row]!));
}

export function mirrorBoardA1H8(board: ChessBoard): ChessBoard {
  return board.map((rank, row) =>
    rank.map((_, col) => board[SIZE - 1 - col]![SIZE - 1 - row]!)
  );
}

export function rotateBoardRight(board: ChessBoard): ChessBoard {
  return Array.from({ length: SIZE }, (_, row) =>
    Array.from({ length: SIZE }, (_, col) => board[SIZE - 1 - col]?.[row] ?? '')
  );
}

export function rotateBoardHalf(board: ChessBoard): ChessBoard {
  return mirrorBoardUpDown(mirrorBoard(board));
}

export function canShift(board: ChessBoard, direction: ShiftDirection) {
  const [dRow, dCol] = SHIFTS[direction];
  return board.every((rank, row) =>
    rank.every((cell, col) => {
      if (!cell) return true;
      const toRow = row + dRow;
      const toCol = col + dCol;
      return toRow >= 0 && toRow < SIZE && toCol >= 0 && toCol < SIZE;
    })
  );
}

export function shiftBoard(
  board: ChessBoard,
  direction: ShiftDirection
): ChessBoard {
  if (!canShift(board, direction)) return board;
  const [dRow, dCol] = SHIFTS[direction];
  return Array.from({ length: SIZE }, (_, row) =>
    Array.from(
      { length: SIZE },
      (_, col) => board[row - dRow]?.[col - dCol] ?? ''
    )
  );
}

export function rotateBoardLeft(board: ChessBoard): ChessBoard {
  return Array.from({ length: SIZE }, (_, row) =>
    Array.from({ length: SIZE }, (_, col) => board[col]?.[SIZE - 1 - row] ?? '')
  );
}

export function swappedCell(cell: BoardCell): BoardCell {
  if (!cell) return cell;
  const named = parseNamedCell(cell);
  if (named)
    return namedCell(OPPOSITE[named.color], named.walk, named.attributes);
  const code = parseCellCode(cell);
  if (code)
    return fairyCode(
      OPPOSITE[code.color],
      code.type as FairyPieceType,
      code.rotation
    );
  return cell === cell.toUpperCase() ? cell.toLowerCase() : cell.toUpperCase();
}

export function swapColours(board: ChessBoard): ChessBoard {
  return board.map((rank) => rank.map(swappedCell));
}

export function reverseColours(board: ChessBoard): ChessBoard {
  return swapColours(mirrorBoardUpDown(board));
}

export function withoutRights(fenMetadata: string): string {
  const [side, , , halfmoves, fullmoves] = fenMetadata.split(' ');
  return `${side || 'w'} - - ${halfmoves || '0'} ${fullmoves || '1'}`;
}

export function otherSide(fenMetadata: string): string {
  const [side, ...rest] = fenMetadata.split(' ');
  return [side === 'b' ? 'w' : 'b', ...rest].join(' ');
}
