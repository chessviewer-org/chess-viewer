import { type BoardArrow, lineArrows } from '@/engines/core/arrows';
import { parseFEN } from '@/shared/utils/fenParser';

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
