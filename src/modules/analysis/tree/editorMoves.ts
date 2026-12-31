import {
  otherSide,
  positionContext,
  serializePosition
} from 'problemist/fairy';
import {
  boardMove,
  directMoveAnimation,
  legalMoves,
  orthodoxMoveAnimation,
  play,
  positionFen,
  readPosition,
  sanMove
} from 'problemist/rules';

import { moveBoardCell } from '@/lib/chess/boardUpdates';
import type { PreviewMove } from '@/lib/engines/core/types';

import type { BoardSnapshot, MoveNote } from './model';
import { describePieceMove } from './notes';

export interface BoardMoveOutcome {
  position: BoardSnapshot;
  note: MoveNote;
  preview: PreviewMove;
}

type LegalMove = Exclude<ReturnType<typeof boardMove>, 'free' | null>;

function playedOutcome(
  metadata: BoardSnapshot['metadata'],
  { text, board, fenMetadata, animation }: LegalMove
): BoardMoveOutcome {
  const position = { board, metadata: { ...metadata, fenMetadata } };
  const preview: PreviewMove = {
    text,
    board,
    fen: serializePosition(board, position.metadata),
    animation
  };
  return {
    position,
    note: { kind: 'move', text, description: `Played ${text}`, move: preview },
    preview
  };
}

function findTurn<Result>(
  { board, metadata }: BoardSnapshot,
  opening: boolean,
  find: (fen: string) => Result | null
): Result | null {
  const ask = (fenMetadata: string) =>
    find(serializePosition(board, { ...metadata, fenMetadata }));
  return (
    ask(metadata.fenMetadata) ??
    (opening ? ask(otherSide(metadata.fenMetadata)) : null)
  );
}

export function promotionMoves(
  current: BoardSnapshot,
  from: [number, number],
  to: [number, number],
  opening = false
): BoardMoveOutcome[] {
  const { board, metadata } = current;
  if (!/^p$/i.test(board[from[0]]?.[from[1]] ?? '') || to[0] % 7 !== 0)
    return [];
  const fen = findTurn(current, opening, (asked) =>
    boardMove(asked, board, from, to) ? asked : null
  );
  if (!fen || boardMove(fen, board, from, to) === 'free') return [];
  const position = readPosition(fen);
  return legalMoves(position)
    .filter(
      (move) =>
        String(move.from) === String(from) && String(move.to) === String(to)
    )
    .map((move) => {
      const next = play(position, move);
      return playedOutcome(metadata, {
        text: sanMove(position, move),
        board: next.board,
        fenMetadata: positionContext(positionFen(next)).fenMetadata,
        animation: orthodoxMoveAnimation(position, move)
      });
    });
}

export function analysisBoardMove(
  current: BoardSnapshot,
  from: [number, number],
  to: [number, number],
  opening = false
): BoardMoveOutcome | null {
  const { board, metadata } = current;
  if (!board[from[0]]?.[from[1]]) return null;
  const legal = findTurn(current, opening, (fen) =>
    boardMove(fen, board, from, to)
  );
  if (legal && legal !== 'free') return playedOutcome(metadata, legal);
  const next = moveBoardCell(board, ...from, ...to);
  if (next === board) return null;
  const note = describePieceMove(board, from, to);
  const animation = directMoveAnimation(board, from, to);
  return {
    position: { board: next, metadata },
    note,
    preview: {
      text: note.text,
      board: next,
      ...(animation ? { animation } : {})
    }
  };
}
