import { getPieceSVG } from 'problemist';

import { buildPieceVector, namespacePieceIds } from '@/lib/pieces/pieceVector';

const GLYPH_BOX = '<svg width="45" height="45"';
const LARGE_GLYPH_BOX = '<svg x="-3" y="-3" width="51" height="51"';

export interface PreviewGlyphs {
  readonly pieces: ReadonlyMap<string, string>;
  readonly units: number;
}

const PIECE_KEYS: Readonly<Record<string, string>> = {
  K: 'wK',
  Q: 'wQ',
  R: 'wR',
  B: 'wB',
  N: 'wN',
  P: 'wP',
  k: 'bK',
  q: 'bQ',
  r: 'bR',
  b: 'bB',
  n: 'bN',
  p: 'bP'
};
export const PREVIEW_PIECE_KEYS = Object.values(PIECE_KEYS);
const MIN_OUTLINE_PX = 0.9;
const OUTLINE_BOOST_MAX_SQUARE_PX = 32;

export function previewGlyphs(
  sources: Readonly<Record<string, string>>
): PreviewGlyphs | null {
  const pieces = new Map<string, string>();
  let units = 0;
  for (const [piece, key] of Object.entries(PIECE_KEYS)) {
    const vector = buildPieceVector(sources[key] ?? '');
    if (!vector) return null;
    units ||= Number(vector.viewBox.split(/[\s,]+/)[2]) || 45;
    pieces.set(
      piece,
      `${GLYPH_BOX} viewBox="${vector.viewBox}">${namespacePieceIds(vector, `cv-${key}-`)}</svg>`
    );
  }
  return { pieces, units };
}

export const enlargePreviewPieces = (svg: string) =>
  svg.replaceAll(GLYPH_BOX, LARGE_GLYPH_BOX);

function inner(svg: string): string {
  return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
}

const replacements = new WeakMap<
  PreviewGlyphs,
  ReadonlyArray<readonly [string, string]>
>();

function glyphReplacements(glyphs: PreviewGlyphs) {
  let known = replacements.get(glyphs);
  if (!known) {
    known = [...glyphs.pieces].flatMap(([piece, glyph]) => {
      const original = getPieceSVG(piece);
      return original ? [[inner(original), glyph] as const] : [];
    });
    replacements.set(glyphs, known);
  }
  return known;
}

export function withPreviewPieces(
  svg: string,
  boardSize: number,
  glyphs: PreviewGlyphs
): string {
  const pieces = glyphReplacements(glyphs).reduce(
    (result, [original, glyph]) => result.replaceAll(original, glyph),
    svg
  );
  const square = boardSize / 8;
  if (square >= OUTLINE_BOOST_MAX_SQUARE_PX) return pieces;
  const width = ((MIN_OUTLINE_PX * glyphs.units) / square).toFixed(2);
  return pieces.replace(
    '</title>',
    `</title><style>svg svg svg [stroke="#000"]{stroke-width:${width}px}</style>`
  );
}
