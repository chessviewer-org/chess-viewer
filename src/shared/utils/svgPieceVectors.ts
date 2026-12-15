import type { ChessBoard } from '@/shared/types';

import {
  buildPieceVector,
  fetchPieceSvgText,
  type PieceVector
} from './pieceSvg';
import {
  assertBoardArtwork,
  getPieceKey,
  waitForPieceImage
} from './pieceUtils';
import { eachSquare } from './svgBoardGeometry';

export async function loadPieceVectors(
  board: ChessBoard,
  pieceImages: Record<string, HTMLImageElement>
): Promise<Map<string, PieceVector>> {
  const keys = new Set<string>();
  eachSquare((row, col) => {
    const key = getPieceKey(board[row]?.[col] ?? '');
    if (key) keys.add(key);
  });

  await Promise.all(
    [...keys].map((key) => {
      const image = pieceImages[key];
      return image ? waitForPieceImage(image) : Promise.resolve();
    })
  );
  assertBoardArtwork(board, pieceImages);

  const vectors = new Map<string, PieceVector>();
  await Promise.all(
    [...keys].map(async (key) => {
      const img = pieceImages[key];
      if (!(img && img.complete && img.naturalWidth > 0)) return;
      const svgText = await fetchPieceSvgText(img.currentSrc || img.src || '');
      const vector = svgText ? buildPieceVector(svgText) : null;
      if (!vector) {
        throw new Error(
          `Vector artwork is unavailable for ${key}. Please retry the SVG export.`
        );
      }
      vectors.set(key, vector);
    })
  );
  return vectors;
}
