import { parseNamedCell } from 'problemist/fairy';
import { isFairyFEN, parseFEN } from 'problemist/fairy';

import type { BoardCell } from '@/lib/types';

import { getPieceKey } from './pieceUtils';
import { standInCell, standInGlyphs } from './standInGlyphs';

export interface PieceImageRequest {
  readonly positions?: string | readonly string[];
  readonly board?: readonly (readonly BoardCell[])[];
  readonly selectedPiece?: BoardCell | null;
}

function requestedCells({
  positions = '',
  board
}: PieceImageRequest): BoardCell[] {
  const cells: BoardCell[] = [];
  if (board) {
    for (const row of board) cells.push(...row);
  } else {
    for (const position of typeof positions === 'string'
      ? [positions]
      : positions) {
      if (!isFairyFEN(position)) continue;
      try {
        cells.push(...parseFEN(position).flat());
      } catch {
        /* Keep validation and error feedback in the owning editor. */
      }
    }
  }
  return cells;
}

function selectedShapes(
  selected: BoardCell,
  cells: readonly BoardCell[],
  glyphs: ReadonlyMap<string, string>
): ReadonlyMap<string, string> {
  const named = parseNamedCell(selected);
  if (!named || glyphs.has(named.walk)) return glyphs;
  return standInGlyphs([
    ...cells.map((cell) => standInCell(cell, glyphs)),
    selected
  ]);
}

const PIECE_KEYS = [
  'wK',
  'wQ',
  'wR',
  'wB',
  'wN',
  'wP',
  'bK',
  'bQ',
  'bR',
  'bB',
  'bN',
  'bP'
] as const;

export function requestedPieceMap(
  request: PieceImageRequest
): Record<string, string> {
  const cells = requestedCells(request);
  const glyphs = standInGlyphs(cells);
  const { selectedPiece } = request;
  const map: Record<string, string> = Object.fromEntries(
    PIECE_KEYS.map((key) => [key, ''])
  );
  const addCell = (cell: BoardCell, shapes: ReadonlyMap<string, string>) => {
    const key = getPieceKey(cell);
    if (!key) return;
    const source = getPieceKey(standInCell(cell, shapes));
    map[key] = source && source !== key ? source : '';
  };
  for (const cell of cells) addCell(cell, glyphs);
  if (selectedPiece)
    addCell(selectedPiece, selectedShapes(selectedPiece, cells, glyphs));
  return Object.fromEntries(
    Object.keys(map)
      .sort()
      .map((key) => [key, map[key]!])
  );
}
