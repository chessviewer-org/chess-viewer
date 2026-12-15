import type { ChessBoard } from '@/shared/types';

import type { Color } from './pieces';

export interface Position {
  board: ChessBoard;
  turn: Color;
  castling: string;
  enPassant: string;
  halfmove: number;
  fullmove: number;
}

export interface Move {
  from: [number, number];
  to: [number, number];
  piece: string;
  capture: boolean;
  promotion?: string;
  kind?: 'enPassant' | 'castleShort' | 'castleLong';
}

export const inside = (row: number, col: number) =>
  row >= 0 && row < 8 && col >= 0 && col < 8;
export const squareName = (row: number, col: number) =>
  `${'abcdefgh'[col]}${8 - row}`;
export const squareCoords = (name: string): [number, number] => [
  8 - Number(name[1]),
  name.charCodeAt(0) - 97
];
export const opponent = (color: Color): Color => (color === 'w' ? 'b' : 'w');

const HOME_RIGHTS: ReadonlyArray<[string, number, number, string]> = [
  ['K', 7, 7, 'R'],
  ['Q', 7, 0, 'R'],
  ['k', 0, 7, 'r'],
  ['q', 0, 0, 'r']
];

function validCastling(board: ChessBoard, castling: string): string {
  const kept = HOME_RIGHTS.filter(
    ([right, row, col, rook]) =>
      castling.includes(right) &&
      board[row]![col] === rook &&
      board[row]![4] === (right === right.toUpperCase() ? 'K' : 'k')
  ).map(([right]) => right);
  return kept.join('') || '-';
}

function validEnPassant(
  board: ChessBoard,
  turn: Color,
  enPassant: string
): string {
  if (!/^[a-h][36]$/.test(enPassant)) return '-';
  const [row, col] = squareCoords(enPassant);
  const dir = turn === 'w' ? 1 : -1;
  const pawn = turn === 'w' ? 'p' : 'P';
  const rank = turn === 'w' ? 2 : 5;
  return row === rank &&
    !board[row]![col] &&
    !board[row - dir]![col] &&
    board[row + dir]![col] === pawn
    ? enPassant
    : '-';
}

export function positionFromFen(board: ChessBoard, fen: string): Position {
  const [, side = 'w', castling = '-', enPassant = '-', half, full] = fen
    .trim()
    .split(/\s+/);
  const turn: Color = side === 'b' ? 'b' : 'w';
  return {
    board,
    turn,
    castling: validCastling(board, castling),
    enPassant: validEnPassant(board, turn, enPassant),
    halfmove: Number(half) || 0,
    fullmove: Number(full) || 1
  };
}

export function positionFenFields(position: Position): string {
  return `${position.turn} ${position.castling} ${position.enPassant} ${position.halfmove} ${position.fullmove}`;
}
