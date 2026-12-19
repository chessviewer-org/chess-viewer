import { cellName } from '@/lib/chess/boardCells';
import { squareName } from '@/lib/chess/rules/moves';
import type { ChessBoard } from '@/lib/types';

import type { MoveNote } from './model';

const name = (piece: string) => {
  const text = cellName(piece);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export function describePieceMove(
  board: ChessBoard,
  from: readonly [number, number],
  to: readonly [number, number]
): MoveNote {
  const piece = board[from[0]]![from[1]]!;
  const captured = board[to[0]]![to[1]]!;
  const source = squareName(...from),
    destination = squareName(...to);
  return {
    kind: 'edit',
    text: `${name(piece)} ${source}–${destination}`,
    description: `${name(piece)} moved from ${source} to ${destination}.${captured ? ` Replaced ${cellName(captured)} on ${destination}.` : ''} Position edit; does not advance the turn.`
  };
}

export function describePiecePlacement(
  board: ChessBoard,
  row: number,
  col: number,
  piece: string
): MoveNote {
  const square = squareName(row, col),
    previous = board[row]![col]!;
  return {
    kind: 'edit',
    text: piece
      ? `+ ${name(piece)} ${square}`
      : `− ${name(previous)} ${square}`,
    description: piece
      ? `Placed ${cellName(piece)} on ${square}.${previous ? ` Replaced ${cellName(previous)}.` : ''}`
      : `Removed ${cellName(previous)} from ${square}.`
  };
}

export function describePositionEdit(
  before: ChessBoard,
  after: ChessBoard
): MoveNote {
  const changes: string[] = [];
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      const old = before[row]![col]!,
        next = after[row]![col]!;
      if (old !== next)
        changes.push(
          `${squareName(row, col)}: ${cellName(old) || 'empty'} → ${cellName(next) || 'empty'}`
        );
    }
  return {
    kind: 'position',
    text: changes.length > 0 ? 'Position edited' : 'Position settings',
    description:
      changes.length > 0
        ? changes.join('; ')
        : 'Side to move, castling rights, or problem settings changed.'
  };
}
