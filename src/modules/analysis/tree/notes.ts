import { cellName } from 'problemist/fairy';
import { squareName } from 'problemist/rules';

import { cellAt } from '@/lib/chess/boardUpdates';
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
  const piece = cellAt(board, ...from);
  const captured = cellAt(board, ...to);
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
    previous = cellAt(board, row, col);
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
  const changes = after.flatMap((rank, row) =>
    rank.flatMap((next, col) => {
      const old = cellAt(before, row, col);
      return old === next
        ? []
        : [
            `${squareName(row, col)}: ${cellName(old) || 'empty'} → ${cellName(next) || 'empty'}`
          ];
    })
  );
  return {
    kind: 'position',
    text: changes.length > 0 ? 'Position edited' : 'Position settings',
    description:
      changes.length > 0
        ? changes.join('; ')
        : 'Side to move, castling rights, or problem settings changed.'
  };
}
