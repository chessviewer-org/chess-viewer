import { boardsEqual } from '@/lib/chess/boardUpdates';
import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';

/** Reconstruct the shared ancestors of a solver's defensive continuation. */
export function solutionSequence(
  solution: SolutionLine,
  moves: readonly PreviewMove[]
): PreviewMove[] {
  if (moves === solution.moves || !moves[0]) return [...moves];
  if (!moves[0].animation) return [...solution.moves, ...moves];
  const candidates = [
    ...solution.moves,
    ...solution.variations.flatMap((line) => line.moves)
  ];
  const prefix: PreviewMove[] = [];
  const used = new Set(moves);
  let before = moves[0].animation.before;
  for (;;) {
    const previous = candidates.find(
      (move) => !used.has(move) && boardsEqual(move.board, before)
    );
    if (!previous) break;
    prefix.unshift(previous);
    used.add(previous);
    if (!previous.animation) break;
    before = previous.animation.before;
  }
  return [...prefix, ...moves];
}

export interface MoveLocation {
  solutionId: number;
  variationId?: number;
  moveIndex: number;
}

export function moveAt(
  solutions: readonly SolutionLine[],
  location: MoveLocation
): PreviewMove | undefined {
  const solution = solutions.find((line) => line.id === location.solutionId);
  const moves =
    location.variationId === undefined
      ? solution?.moves
      : solution?.variations.find((line) => line.id === location.variationId)
          ?.moves;
  return moves?.[location.moveIndex];
}

type LinePart = { key: string; text: string } & (
  | { move: PreviewMove; moveIndex: number }
  | { move?: undefined; moveIndex?: undefined }
);

export function moveTokens(
  text: string,
  moves: readonly PreviewMove[]
): LinePart[] {
  const parts: LinePart[] = [];
  let offset = 0;
  for (const [moveIndex, move] of moves.entries()) {
    const index = text.indexOf(move.text, offset);
    if (index < 0) continue;
    if (index > offset)
      parts.push({
        key: `text:${text.slice(0, index)}`,
        text: text.slice(offset, index)
      });
    offset = index + move.text.length;
    parts.push({
      key: `move:${text.slice(0, offset)}`,
      text: move.text,
      move,
      moveIndex
    });
  }
  if (offset < text.length)
    parts.push({ key: `tail:${text}`, text: text.slice(offset) });
  return parts;
}
