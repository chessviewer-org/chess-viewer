import {
  PIECE_SET_POPULARITY,
  PIECE_SETS as ALL_PIECE_SETS
} from '@chessviewer-org/chess-viewer';

import type { PieceSet } from '@/lib/types';

export type PieceSort = 'popular' | 'name';

// Constants
const UNAVAILABLE_PIECE_IDS = new Set(['alpha', 'reillycraig', 'riohacha']);

export const AVAILABLE_PIECE_SETS: PieceSet[] = ALL_PIECE_SETS.filter(
  (set) => !UNAVAILABLE_PIECE_IDS.has(set.id)
);

const POPULARITY_RANK = new Map(
  PIECE_SET_POPULARITY.map((id, index) => [id, index])
);

export function sortPieceSets(sort: PieceSort): PieceSet[] {
  const copy = [...AVAILABLE_PIECE_SETS];
  if (sort === 'name') {
    return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
  return copy.sort((a, b) => {
    const ra = POPULARITY_RANK.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const rb = POPULARITY_RANK.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });
}
