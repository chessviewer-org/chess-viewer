import {
  buildPieceVector,
  fetchPieceSvgText,
  type PieceVector
} from '@/lib/pieces/pieceSvg';
import {
  assertBoardArtwork,
  getPieceKey,
  waitForPieceImage
} from '@/lib/pieces/pieceUtils';
import type { ChessBoard } from '@/lib/types';
import { eachSquare } from '@/modules/export/render/svgBoardGeometry';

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

  const loaded = await Promise.all(
    [...keys].map(async (key): Promise<[string, PieceVector] | null> => {
      const img = pieceImages[key];
      if (!(img && img.complete && img.naturalWidth > 0)) return null;
      const svgText = await fetchPieceSvgText(img.currentSrc || img.src || '');
      const vector = svgText ? buildPieceVector(svgText) : null;
      if (!vector) {
        throw new Error(
          `Vector artwork is unavailable for ${key}. Please retry the SVG export.`
        );
      }
      return [key, vector];
    })
  );
  return new Map(loaded.filter((entry) => entry !== null));
}
