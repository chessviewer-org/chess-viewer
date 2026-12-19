import { parseFEN } from '@/lib/chess/fenParser';
import { type BoardArrow, lineArrows } from '@/lib/engines/core/arrows';

export function safeLineArrows(
  fen: string,
  firstMoves: Parameters<typeof lineArrows>[1],
  kind?: Parameters<typeof lineArrows>[2]
): BoardArrow[] {
  try {
    return lineArrows(parseFEN(fen), firstMoves, kind);
  } catch {
    return [];
  }
}
