import { normalizePositionFEN, parseFEN } from '@/lib/chess/fenParser';
import {
  inCheck,
  legalMoves,
  type Move,
  type Position
} from '@/lib/chess/rules/moves';
import {
  checkedPosition,
  isOrthodoxBoard,
  positionFen
} from '@/lib/chess/rules/position';

export interface SearchInput {
  fen: string;
  position: Position;
  moves: Move[];
}

export function buildSearchInput(
  source: string,
  hypothetical = false
): SearchInput {
  const normalized = normalizePositionFEN(source);
  const board = parseFEN(normalized);
  if (!isOrthodoxBoard(board))
    throw new Error(
      'Stockfish plays orthodox chess. Use standard pieces only.'
    );
  const position = checkedPosition(board, normalized, hypothetical);
  return {
    fen: positionFen(position),
    position,
    moves: legalMoves(position)
  };
}

export function gameEndMessage({ position, moves }: SearchInput): string {
  if (moves.length > 0) return '';
  return inCheck(position, position.turn)
    ? `Checkmate. ${position.turn === 'w' ? 'Black' : 'White'} wins.`
    : 'Stalemate. The game is drawn.';
}
