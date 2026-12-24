import {
  buildPieceVector,
  fitPiece,
  namespacePieceIds
} from '../src/lib/pieces/pieceVector.ts';

export const FAIRY_ROTATIONS = [90, 180, 270];
export const PIECE_TYPES = ['K', 'Q', 'R', 'B', 'N', 'P'];
export const BASE_COLORS = ['w', 'b'];
export const NEUTRAL_COLOR = 'n';

// Directory under public that holds the generated fairy variants.
export const FAIRY_DIR = 'fairypiece';

const SIZE = 100;
const HALF = SIZE / 2;
const PIXELS = 512;

function artwork(svg, prefix) {
  const vector = buildPieceVector(svg);
  if (!vector) throw new Error('Piece artwork has no usable viewBox or body');
  return `<g transform="${fitPiece(vector, 0, 0, SIZE)}">${namespacePieceIds(vector, prefix)}</g>`;
}

function halfMask(id, x) {
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${SIZE}" height="${SIZE}">` +
    `<rect x="${x}" width="${HALF}" height="${SIZE}" fill="#fff"/></mask>`
  );
}

function wrap(body, rotation, defs = '') {
  const content = rotation
    ? `<g transform="rotate(${rotation} ${HALF} ${HALF})">${body}</g>`
    : body;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${SIZE} ${SIZE}" width="${PIXELS}" height="${PIXELS}">` +
    `${defs}${content}</svg>\n`
  );
}

export function rotatedPiece(svg, rotation) {
  return wrap(artwork(svg, 'p-'), rotation);
}

export function neutralPiece(whiteSvg, blackSvg, rotation = 0) {
  return wrap(
    `<g mask="url(#left)">${artwork(whiteSvg, 'w-')}</g>` +
      `<g mask="url(#right)">${artwork(blackSvg, 'b-')}</g>`,
    rotation,
    `<defs>${halfMask('left', 0)}${halfMask('right', HALF)}</defs>`
  );
}

export function fairyFileName(color, type, rotation = 0) {
  return `${color}${type}${rotation ? rotation : ''}.svg`;
}

export function fairyPiecesForSet(readBase) {
  const files = new Map();
  for (const type of PIECE_TYPES) {
    const white = readBase(`w${type}.svg`);
    const black = readBase(`b${type}.svg`);
    for (const rotation of FAIRY_ROTATIONS) {
      files.set(
        fairyFileName('w', type, rotation),
        rotatedPiece(white, rotation)
      );
      files.set(
        fairyFileName('b', type, rotation),
        rotatedPiece(black, rotation)
      );
    }
    for (const rotation of [0, ...FAIRY_ROTATIONS]) {
      files.set(
        fairyFileName(NEUTRAL_COLOR, type, rotation),
        neutralPiece(white, black, rotation)
      );
    }
  }
  return files;
}
