import { inCheck } from './attacks';
import {
  type Move,
  opponent,
  type Position,
  squareCoords,
  squareName
} from './chessPosition';
import type { Color } from './pieces';
import { pieceOf } from './pieces';
import { pseudoMoves } from './pseudoMoves';

export type { Color };
export { inCheck, kingSquare } from './attacks';
export {
  type Move,
  type Position,
  positionFenFields,
  positionFromFen,
  squareName
} from './chessPosition';

const CASTLE_RIGHTS: Record<string, string> = {
  '7,0': 'Q',
  '7,7': 'K',
  '0,0': 'q',
  '0,7': 'k'
};

function promotionCell(cell: string, letter: string): string {
  const upper = letter.toUpperCase();
  if (cell.length === 2) return `n${upper}`;
  return cell === 'P' ? upper : letter;
}

export function play(position: Position, move: Move): Position {
  const board = position.board.map((rank) => [...rank]);
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  board[tr]![tc] = move.promotion
    ? promotionCell(move.piece, move.promotion)
    : move.piece;
  board[fr]![fc] = '';
  if (move.kind === 'enPassant') board[fr]![tc] = '';
  if (move.kind === 'castleShort') {
    board[fr]![5] = board[fr]![7]!;
    board[fr]![7] = '';
  }
  if (move.kind === 'castleLong') {
    board[fr]![3] = board[fr]![0]!;
    board[fr]![0] = '';
  }
  const lost = new Set(
    [CASTLE_RIGHTS[`${fr},${fc}`], CASTLE_RIGHTS[`${tr},${tc}`]].filter(Boolean)
  );
  if (move.piece === 'K' || move.piece === 'k')
    for (const right of position.turn === 'w' ? 'KQ' : 'kq') lost.add(right);
  const castling =
    [...position.castling].filter((right) => !lost.has(right)).join('') || '-';
  const isPawn = pieceOf(move.piece)?.walk === 'P';
  return {
    board,
    turn: opponent(position.turn),
    castling,
    enPassant:
      isPawn && Math.abs(tr - fr) === 2 && /^[Pp]$/.test(move.piece)
        ? squareName((fr + tr) / 2, fc)
        : '-',
    halfmove: isPawn || move.capture ? 0 : position.halfmove + 1,
    fullmove: position.fullmove + (position.turn === 'b' ? 1 : 0)
  };
}

export function legalMoves(position: Position): Move[] {
  return pseudoMoves(position).filter(
    (move) => !inCheck(play(position, move), position.turn)
  );
}

export function destinations(
  position: Position,
  row: number,
  col: number
): Array<{ to: [number, number]; capture: boolean }> {
  const seen = new Set<string>();
  return legalMoves(position)
    .filter((move) => move.from[0] === row && move.from[1] === col)
    .filter((move) => !seen.has(`${move.to}`) && !!seen.add(`${move.to}`))
    .map(({ to, capture }) => ({ to, capture }));
}

export function parseUciMove(
  position: Position,
  uci: string,
  moves: Move[] = legalMoves(position)
): Move | undefined {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return undefined;
  const from = squareCoords(uci.slice(0, 2));
  const to = squareCoords(uci.slice(2, 4));
  return moves.find(
    (move) =>
      move.from[0] === from[0] &&
      move.from[1] === from[1] &&
      move.to[0] === to[0] &&
      move.to[1] === to[1] &&
      move.promotion === (uci[4] || undefined)
  );
}

export function sanMove(
  position: Position,
  move: Move,
  moves: Move[] = legalMoves(position)
): string {
  const walk = pieceOf(move.piece)?.walk ?? '';
  const type = walk === 'S' ? 'N' : walk;
  const target = squareName(...move.to);
  const origin = squareName(...move.from);
  let text: string;
  if (move.kind === 'castleShort') text = 'O-O';
  else if (move.kind === 'castleLong') text = 'O-O-O';
  else if (type === 'P') {
    text = `${move.capture ? `${origin[0]}x` : ''}${target}${move.promotion ? `=${move.promotion.toUpperCase()}` : ''}`;
  } else {
    const rivals = moves.filter(
      (other) =>
        other.from.join() !== move.from.join() &&
        other.piece === move.piece &&
        other.to[0] === move.to[0] &&
        other.to[1] === move.to[1]
    );
    const sameFile = rivals.some((other) => other.from[1] === move.from[1]);
    const sameRank = rivals.some((other) => other.from[0] === move.from[0]);
    const hint =
      rivals.length === 0
        ? ''
        : !sameFile
          ? origin[0]!
          : !sameRank
            ? origin[1]!
            : origin;
    text = `${type}${hint}${move.capture ? 'x' : ''}${target}`;
  }
  const next = play(position, move);
  if (!inCheck(next, next.turn)) return text;
  return `${text}${legalMoves(next).length > 0 ? '+' : '#'}`;
}
