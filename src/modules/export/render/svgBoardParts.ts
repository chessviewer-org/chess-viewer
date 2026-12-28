import {
  getCoordinateParams,
  getDisplayCoordinates,
  HATCH_DIVISIONS,
  hatchLineWidth,
  isLightSquare,
  pieceHaloRadius
} from 'problemist';
import type { CaptionLayout } from 'problemist/popeye';

import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import {
  fitPiece,
  namespacePieceIds,
  type PieceVector
} from '@/lib/pieces/pieceVector';
import type { ChessBoard } from '@/lib/types';
import { SQUARES } from '@/modules/export/drawSquares';

import {
  type BoardGeometry,
  escapeXmlAttr,
  HALO_ID,
  HATCH_ID
} from './svgBoardGeometry';

const FONT_FAMILY =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const placed = (id: string, transform: string) =>
  `<use href="#${id}" xlink:href="#${id}" transform="${transform}"/>`;

function hatchPath(size: number): string {
  const half = hatchLineWidth(size) / Math.SQRT2;
  const point = (x: number, y: number) =>
    `${Number(x.toFixed(3))},${Number(y.toFixed(3))}`;
  const top = (sum: number) =>
    point(Math.min(sum, size), Math.max(0, sum - size));
  const left = (sum: number) =>
    point(Math.max(0, sum - size), Math.min(sum, size));
  return Array.from({ length: HATCH_DIVISIONS * 2 + 1 }, (_, line) => {
    const middle = (line * size) / HATCH_DIVISIONS;
    const from = Math.max(0, middle - half);
    const to = Math.min(size * 2, middle + half);
    const sums = line === HATCH_DIVISIONS ? [from, middle, to] : [from, to];
    return `M${[...sums.map(top), ...sums.reverse().map(left)].join('L')}Z`;
  }).join('');
}

function hoistDefs(content: string) {
  const defs: string[] = [];
  const body = content.replaceAll(
    /<defs\b[^>]*?(?:\/>|>([\s\S]*?)<\/defs>)/g,
    (_match, inner = '') => {
      defs.push(inner);
      return '';
    }
  );
  return { defs: defs.join(''), body };
}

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
      `<path id="${HATCH_ID}" d="${hatchPath(g.squarePx)}" fill="${escapeXmlAttr(darkSquare)}"/>`,
      `<filter id="${HALO_ID}" x="-20%" y="-20%" width="140%" height="140%">` +
        `<feMorphology in="SourceAlpha" operator="dilate" radius="${pieceHaloRadius(g.squarePx)}" result="spread"/>` +
        `<feFlood flood-color="${escapeXmlAttr(lightSquare)}"/>` +
        `<feComposite in2="spread" operator="in"/></filter>`
    );
  }
  for (const [key, vector] of vectors) {
    const id = `cv-p-${key}`;
    const { defs, body } = hoistDefs(namespacePieceIds(vector, `${id}-`));
    parts.push(`${defs}<g id="${id}">${body}</g>`);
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
    const { frameOffset: f, totalWidth: w, boardCanvasHeight: h } = g;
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
  for (const [row, col] of SQUARES) {
    const [visRow, visCol] = getDisplayCoordinates(row, col, flipped);
    const isLight = isLightSquare(row, col);
    const color = isLight || hatched ? lightSquare : darkSquare;
    const x = g.boardX + visCol * g.squarePx;
    const y = g.boardY + visRow * g.squarePx;
    const rect = `<rect x="${x}" y="${y}" width="${g.squarePx}" height="${g.squarePx}" `;
    parts.push(`${rect}fill="${escapeXmlAttr(color)}"/>`);
    if (hatched && !isLight)
      parts.push(placed(HATCH_ID, `translate(${x} ${y})`));
  }
  return parts;
}

export function piecesSVG(
  g: BoardGeometry,
  board: ChessBoard,
  vectors: Map<string, PieceVector>,
  flipped: boolean,
  hatched: boolean
): string[] {
  const parts: string[] = [];
  for (const [row, col] of SQUARES) {
    const key = getPieceKey(board[row]?.[col] ?? '');
    const vector = key && vectors.get(key);
    if (!key || !vector) continue;
    const [visRow, visCol] = getDisplayCoordinates(row, col, flipped);
    const x = g.boardX + visCol * g.squarePx;
    const y = g.boardY + visRow * g.squarePx;
    const piece = placed(`cv-p-${key}`, fitPiece(vector, x, y, g.squarePx));
    const onHatch = hatched && !isLightSquare(row, col);
    if (onHatch) parts.push(`<g filter="url(#${HALO_ID})">${piece}</g>`);
    parts.push(piece);
  }
  return parts;
}

export function outlineSVG(g: BoardGeometry): string {
  const { outline } = g;
  const size = g.boardPx + outline;
  return (
    `<rect x="${g.boardX - outline / 2}" y="${g.boardY - outline / 2}" ` +
    `width="${size}" height="${size}" fill="none" stroke="#000000" stroke-width="${outline}"/>`
  );
}

export function coordinatesSVG(g: BoardGeometry, flipped: boolean): string[] {
  const files = flipped ? [...FILES].reverse() : FILES;
  const ranks = flipped ? [...RANKS].reverse() : RANKS;
  const { fontSize } = getCoordinateParams(g.boardPx);
  const textAttrs =
    `font-family="${escapeXmlAttr(FONT_FAMILY)}" font-size="${fontSize}" ` +
    `font-weight="600" fill="#000000" text-anchor="middle"`;
  const parts: string[] = [];

  for (const [col, file] of files.entries()) {
    const x = g.boardX + col * g.squarePx + g.squarePx / 2;
    const y =
      g.boardY + g.boardPx + g.outline + g.borderPx * 0.55 + fontSize * 0.35;
    parts.push(`<text x="${x}" y="${y}" ${textAttrs}>${file}</text>`);
  }
  for (const [row, rank] of ranks.entries()) {
    const x = g.frameOffset + g.borderPx * 0.5;
    const y = g.boardY + row * g.squarePx + g.squarePx / 2 + fontSize * 0.35;
    parts.push(`<text x="${x}" y="${y}" ${textAttrs}>${rank}</text>`);
  }
  return parts;
}

export function captionSVG(g: BoardGeometry, caption: CaptionLayout): string[] {
  if (caption.lines.length === 0) return [];
  const { fontSize, lineHeight, padding } = caption;
  const lines = caption.lines.map(
    (line, index) =>
      `<text x="${g.boardX}" y="${g.boardCanvasHeight + padding + fontSize + index * lineHeight}">${escapeXmlAttr(line)}</text>`
  );
  const font = `font-family="Arial,sans-serif" font-size="${fontSize}"`;
  return [
    `<g ${font} fill="white" stroke="white" stroke-width="${fontSize / 7}" stroke-linejoin="round" aria-hidden="true">`,
    ...lines,
    '</g>',
    `<g ${font} fill="black">`,
    ...lines,
    '</g>'
  ];
}
