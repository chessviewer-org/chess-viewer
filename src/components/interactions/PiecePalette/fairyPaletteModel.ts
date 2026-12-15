import {
  COMPOSITION_SYMBOL_TYPES,
  type FairyColor,
  type FairyPieceType,
  type FairyRotation
} from '@/shared/constants/fairyPieces';
import { cellName, symbolCell } from '@/shared/utils/boardCells';

import type { PaletteGroup } from './PiecePalette';

export const PIECES: readonly FairyPieceType[] = ['K', 'Q', 'R', 'B', 'N', 'P'];
export const MARKERS: readonly FairyPieceType[] = COMPOSITION_SYMBOL_TYPES;
export const COLORS: readonly { color: FairyColor; label: string }[] = [
  { color: 'w', label: 'White' },
  { color: 'b', label: 'Black' },
  { color: 'n', label: 'Neutral' }
];
export const COLOR_OPTIONS = COLORS.map(({ color, label }) => ({
  value: color,
  label
}));
export const TABS = [
  { id: 'symbols', label: 'Symbols', shortLabel: 'Symbols' },
  { id: 'named', label: 'Named pieces', shortLabel: 'Named' }
] as const;
export type PaletteTab = (typeof TABS)[number]['id'];

export const asColor = (value: unknown): FairyColor =>
  value === 'b' || value === 'n' ? value : 'w';

export function entry(
  color: FairyColor,
  type: FairyPieceType,
  rotation: FairyRotation
) {
  const piece = symbolCell(color, type, rotation);
  return { piece, name: cellName(piece) };
}

export function pieceGroups(rotation: FairyRotation): PaletteGroup[] {
  return COLORS.map(({ color, label }) => ({
    label,
    entries: PIECES.map((type) => entry(color, type, rotation))
  }));
}
