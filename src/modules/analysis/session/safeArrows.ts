import { parseFEN } from 'problemist/fairy';

import { boardsEqual } from '@/lib/chess/boardUpdates';
import { type BoardArrow, lineArrows } from '@/lib/engines/core/arrows';
import type { PreviewMove } from '@/lib/engines/core/types';

export function safeLineArrows(
  fen: string,
  firstMoves: ReadonlyArray<PreviewMove | undefined>,
  kind?: Parameters<typeof lineArrows>[2]
): BoardArrow[] {
  try {
    const board = parseFEN(fen);
    const startsHere = (move: PreviewMove | undefined) =>
      !move?.animation || boardsEqual(move.animation.before, board);
    return lineArrows(
      board,
      firstMoves.map((move) => (startsHere(move) ? move?.board : undefined)),
      kind
    );
  } catch {
    return [];
  }
}
