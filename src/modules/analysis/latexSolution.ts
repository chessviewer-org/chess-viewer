import { positionContext } from '@/lib/chess/fenParser';
import type { SolutionLine } from '@/lib/engines/core/types';

export function stockfishSolution(
  fen: string,
  lines: readonly SolutionLine[]
): string {
  const fields = positionContext(fen).fenMetadata.split(' ');
  const firstBlack = fields[0] === 'b';
  const firstNumber = Number(fields[4]) || 1;
  return lines
    .filter((line) => line.moves.length > 0)
    .map((line) => {
      const moves = line.moves
        .map((move, index) => {
          const ply = index + Number(firstBlack);
          const number = firstNumber + Math.floor(ply / 2);
          return (
            (ply % 2 === 0
              ? number + '. '
              : index === 0
                ? number + '... '
                : '') + move.text
          );
        })
        .join(' ');
      return (line.score ? '[' + line.score + '] ' : '') + moves;
    })
    .join('\n');
}
