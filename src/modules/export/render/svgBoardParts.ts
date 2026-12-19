import {
  getDisplayCoordinates,
  hatchPatternSVG,
  isLightSquare,
  pieceHaloFilterSVG,
  pieceHaloRadius,
  sanitizeInput
} from '@chessviewer-org/chess-viewer';

import { namespacePieceIds, type PieceVector } from '@/lib/pieces/pieceSvg';
import { getPieceKey } from '@/lib/pieces/pieceUtils';
import type { CaptionLayout } from '@/lib/popeye/compositionCaption';
import type { ChessBoard } from '@/lib/types';

import {
  type BoardGeometry,
  eachSquare,
  escapeXmlAttr,
  HALO_ID,
  HATCH_ID
} from './svgBoardGeometry';

const FONT_FAMILY =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export function defsSVG(
  g: BoardGeometry,
  vectors: Map<string, PieceVector>,
  hatched: boolean,
  lightSquare: string,
  darkSquare: string
): string[] {
  if (vectors.size === 0 && !hatched) return [];
  const parts = ['<defs>'];
  if (hatched) {
    parts.push(
      hatchPatternSVG(
        HATCH_ID,
        g.squarePx,
        g.boardX,
        g.boardY,
        sanitizeInput(darkSquare)
      ),
      pieceHaloFilterSVG(
        HALO_ID,
        pieceHaloRadius(g.squarePx),
        sanitizeInput(lightSquare)
      )
    );
  }
  for (const [key, vector] of vectors) {
    const symbolId = `cv-p-${key}`;
    const content = namespacePieceIds(vector, `${symbolId}-`);
    parts.push(
      `<symbol id="${symbolId}" viewBox="${escapeXmlAttr(vector.viewBox)}">${content}</symbol>`
    );
  }
  parts.push('</defs>');
  return parts;
}

export function backdropSVG(
  g: BoardGeometry,
  withBorder: boolean,
  withFrame: boolean
): string[] {
  const parts: string[] = [];
  const { frameOffset, borderPx, outline, boardPx } = g;
  if (withBorder) {
    const span = boardPx + outline * 2;
    parts.push(
      `<rect x="${frameOffset}" y="${frameOffset}" ` +
        `width="${borderPx}" height="${span}" fill="#ffffff"/>`,
      `<rect x="${frameOffset}" y="${frameOffset + span}" ` +
        `width="${borderPx + span}" height="${borderPx}" fill="#ffffff"/>`
    );
  }
  if (withFrame) {
    const f = g.framePx / 2;
    const { totalWidth: w, boardCanvasHeight: h } = g;
    parts.push(
      `<rect x="0" y="0" width="${w}" height="${f}" fill="#333333"/>`,
      `<rect x="0" y="${h - f}" width="${w}" height="${f}" fill="#333333"/>`,
      `<rect x="0" y="0" width="${f}" height="${h}" fill="#333333"/>`,
      `<rect x="${w - f}" y="0" width="${f}" height="${h}" fill="#333333"/>`
    );
  }
  parts.push(
    `<rect x="${g.boardX - outline}" y="${g.boardY - outline}" ` +
      `width="${boardPx + outline * 2}" height="${boardPx + outline * 2}" fill="#000000"/>`
  );
  return parts;
}

export function squaresSVG(
  g: BoardGeometry,
  flipped: boolean,
  hatched: boolean,
  lightSquare: string,
  darkSquare: string
): string[] {
  const parts: string[] = [];
  eachSquare((row, col) => {
    const [visRow, visCol] = getDisplayCoordinates(row, col, flipped);
    const isLight = isLightSquare(row, col);
    const color = isLight || hatched ? lightSquare : darkSquare;
    const x = g.boardX + visCol * g.squarePx;
    const y = g.boardY + visRow * g.squarePx;
    const rect = `<rect x="${x}" y="${y}" width="${g.squarePx}" height="${g.squarePx}" `;
    parts.push(`${rect}fill="${sanitizeInput(color)}"/>`);
    if (hatched && !isLight) parts.push(`${rect}fill="url(#${HATCH_ID})"/>`);
  });
  return parts;
}

export function piecesSVG(
  g: BoardGeometry,
  board: ChessBoard,
  flipped: boolean,
  hatched: boolean
): string[] {
  const parts: string[] = [];
  eachSquare((row, col) => {
    const key = getPieceKey(board[row]?.[col] ?? '');
    if (!key) return;
    const [visRow, visCol] = getDisplayCoordinates(row, col, flipped);
    const x = g.boardX + visCol * g.squarePx;
    const y = g.boardY + visRow * g.squarePx;
    const size = `width="${g.squarePx}" height="${g.squarePx}"`;
    const piece = `<use href="#cv-p-${key}" xlink:href="#cv-p-${key}" x="0" y="0" ${size}/>`;
    const onHatch = hatched && !isLightSquare(row, col);
    parts.push(
      `<svg x="${x}" y="${y}" ${size}>` +
        (onHatch ? `<g filter="url(#${HALO_ID})">${piece}</g>` : piece) +
        `</svg>`
    );
  });
  return parts;
}

export function coordinatesSVG(g: BoardGeometry, flipped: boolean): string[] {
  const files = flipped ? [...FILES].reverse() : FILES;
  const ranks = flipped ? [...RANKS].reverse() : RANKS;
  const fontSize = Math.round(Math.max(10, Math.min(480, g.borderPx * 0.72)));
  const textAttrs =
    `font-family="${sanitizeInput(FONT_FAMILY)}" font-size="${fontSize}" ` +
    `font-weight="600" fill="${sanitizeInput('#000000')}" text-anchor="middle"`;
  const parts: string[] = [];

  for (let col = 0; col < 8; col++) {
    const x = g.boardX + col * g.squarePx + g.squarePx / 2;
    const y =
      g.boardY + g.boardPx + g.outline + g.borderPx * 0.55 + fontSize * 0.35;
    parts.push(
      `<text x="${x}" y="${y}" ${textAttrs}>${sanitizeInput(files[col])}</text>`
    );
  }
  for (let row = 0; row < 8; row++) {
    const x = g.frameOffset + g.borderPx * 0.5;
    const y = g.boardY + row * g.squarePx + g.squarePx / 2 + fontSize * 0.35;
    parts.push(
      `<text x="${x}" y="${y}" ${textAttrs}>${sanitizeInput(ranks[row])}</text>`
    );
  }
  return parts;
}

export function captionSVG(g: BoardGeometry, caption: CaptionLayout): string[] {
  if (caption.lines.length === 0) return [];
  return [
    `<g font-family="Arial,sans-serif" font-size="${caption.fontSize}" fill="black" stroke="white" stroke-width="${caption.fontSize / 7}" stroke-linejoin="round" paint-order="stroke fill">`,
    ...caption.lines.map(
      (line, index) =>
        `<text x="${g.boardX}" y="${g.boardCanvasHeight + caption.padding + caption.fontSize + index * caption.lineHeight}">${escapeXmlAttr(line)}</text>`
    ),
    '</g>'
  ];
}
