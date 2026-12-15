import type { ChessBoard } from '@/shared/types';

import { inside, opponent, type Position } from './chessPosition';
import { type Color, pieceOf, type Spec, SPECS } from './pieces';

export function reach(
  board: ChessBoard,
  row: number,
  col: number,
  spec: Spec
): Array<[number, number]> {
  const squares: Array<[number, number]> = [];
  for (const [dr, dc] of spec.leap)
    if (inside(row + dr, col + dc)) squares.push([row + dr, col + dc]);
  for (const [dr, dc] of spec.ride)
    for (let r = row + dr, c = col + dc; inside(r, c); r += dr, c += dc) {
      squares.push([r, c]);
      if (pieceOf(board[r]![c]!)) break;
    }
  for (const [dr, dc] of spec.hop) {
    let r = row + dr;
    let c = col + dc;
    while (inside(r, c) && !pieceOf(board[r]![c]!)) {
      r += dr;
      c += dc;
    }
    if (inside(r + dr, c + dc)) squares.push([r + dr, c + dc]);
  }
  return squares;
}

export const pawnStep = (mover: Color) => (mover === 'w' ? -1 : 1);

export function isAttacked(
  board: ChessBoard,
  row: number,
  col: number,
  by: Color
): boolean {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const piece = pieceOf(board[r]![c]!);
      if (!piece || (piece.color !== by && piece.color !== 'n')) continue;
      if (piece.walk === 'P') {
        if (r + pawnStep(by) === row && Math.abs(c - col) === 1) return true;
        continue;
      }
      const spec = SPECS[piece.walk];
      if (
        spec &&
        reach(board, r, c, spec).some(([tr, tc]) => tr === row && tc === col)
      )
        return true;
    }
  return false;
}

export function kingSquare(
  board: ChessBoard,
  color: Color
): [number, number] | null {
  const king = color === 'w' ? 'K' : 'k';
  for (let row = 0; row < 8; row++) {
    const col = board[row]!.indexOf(king);
    if (col >= 0) return [row, col];
  }
  return null;
}

export function inCheck(position: Position, color: Color): boolean {
  const { board } = position;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const piece = pieceOf(board[r]![c]!);
      if (
        piece?.walk === 'K' &&
        piece.color === color &&
        isAttacked(board, r, c, opponent(color))
      )
        return true;
    }
  return false;
}
