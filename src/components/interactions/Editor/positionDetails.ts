import { positionFromFen } from '@/engines/rules/chessPosition';
import type { Color } from '@/engines/rules/pieces';
import type { ChessBoard } from '@/shared/types';
import { positionContext } from '@/shared/utils/fenParser';

export const CASTLING_RIGHTS = [
  { key: 'K', label: 'White kingside' },
  { key: 'Q', label: 'White queenside' },
  { key: 'k', label: 'Black kingside' },
  { key: 'q', label: 'Black queenside' }
] as const;

export function readPositionDetails(fen: string) {
  const { fenMetadata, commands } = positionContext(fen);
  const [
    turn,
    castling = '-',
    enPassant = '-',
    halfmove = '0',
    fullmove = '1'
  ] = fenMetadata.split(/\s+/);
  return {
    turn: turn === 'b' ? ('b' as const) : ('w' as const),
    castling,
    enPassant,
    halfmove,
    fullmove,
    composition: commands !== undefined
  };
}

export function availablePositionRights(board: ChessBoard, turn: Color) {
  const castling = positionFromFen(board, `board ${turn} KQkq - 0 1`).castling;
  const rank = turn === 'w' ? '6' : '3';
  const enPassant = [...'abcdefgh']
    .map((file) => file + rank)
    .filter(
      (square) =>
        positionFromFen(board, `board ${turn} - ${square} 0 1`).enPassant ===
        square
    );
  return { castling, enPassant };
}

export function positionDetailsMetadata(
  board: ChessBoard,
  current: ReturnType<typeof readPositionDetails>,
  turn: Color,
  castling: string,
  enPassant: string
): string {
  const rights = positionFromFen(
    board,
    `board ${turn} ${castling} ${enPassant}`
  );
  return [
    turn,
    rights.castling,
    rights.enPassant,
    current.halfmove,
    current.fullmove
  ].join(' ');
}
