import type { ActiveHistoryEntry } from '@/lib/types';
import { isActive } from '@/modules/history/store/historySnapshot';
import { usableFen } from '@/modules/latex/project/fenCheck';

export function historyCandidates(
  cards: readonly ActiveHistoryEntry[],
  limit: number
): ActiveHistoryEntry[] {
  const seen = new Set<string>();
  const result: ActiveHistoryEntry[] = [];
  for (const card of cards) {
    if (result.length >= limit) break;
    if (!isActive(card) || seen.has(card.fen) || usableFen(card.fen) === null)
      continue;
    seen.add(card.fen);
    result.push(card);
  }
  return result;
}
