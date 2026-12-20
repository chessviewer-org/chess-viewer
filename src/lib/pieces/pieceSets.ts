import type { PieceSet } from '@/lib/types';

export type PieceSort = 'popular' | 'name';

export const AVAILABLE_PIECE_SETS: readonly PieceSet[] = [
  { id: 'cburnett', name: 'Classic (CBurnett)' },
  { id: 'merida', name: 'Merida' },
  { id: 'staunty', name: 'Staunty' },
  { id: 'maestro', name: 'Maestro' },
  { id: 'horsey', name: 'Horsey' },
  { id: 'fantasy', name: 'Fantasy' },
  { id: 'leipzig', name: 'Leipzig' },
  { id: 'pixel', name: 'Pixel' },
  { id: 'gioco', name: 'Gioco' },
  { id: 'governor', name: 'Governor' },
  { id: 'tatiana', name: 'Tatiana' },
  { id: 'dubrovny', name: 'Dubrovny' },
  { id: 'fresca', name: 'Fresca' },
  { id: 'cardinal', name: 'Cardinal' },
  { id: 'icpieces', name: 'IC Pieces' },
  { id: 'companion', name: 'Companion' },
  { id: 'california', name: 'California' },
  { id: 'pirouetti', name: 'Pirouetti' },
  { id: 'kosal', name: 'Kosal' },
  { id: 'spatial', name: 'Spatial' }
];

export function sortPieceSets(sort: PieceSort): PieceSet[] {
  const copy = [...AVAILABLE_PIECE_SETS];
  return sort === 'name'
    ? copy.sort((a, b) => a.name.localeCompare(b.name))
    : copy;
}
