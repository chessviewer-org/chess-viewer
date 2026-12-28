import { fetchPieceSvgText } from '@/lib/pieces/pieceSvg';
import { buildPieceVector, type PieceVector } from '@/lib/pieces/pieceVector';
import type { ChessBoard } from '@/lib/types';

import { prepareArtwork, presentPieceKeys } from './boardArtwork';

export async function loadPieceVectors(
  board: ChessBoard,
  pieceImages: Record<string, HTMLImageElement>
): Promise<Map<string, PieceVector>> {
  const keys = presentPieceKeys(board);
  await prepareArtwork(board, keys, pieceImages);

  return new Map(
    await Promise.all(
      [...keys].map(async (key): Promise<[string, PieceVector]> => {
        const image = pieceImages[key];
        const text =
          image && (await fetchPieceSvgText(image.currentSrc || image.src));
        const vector = text ? buildPieceVector(text) : null;
        if (!vector)
          throw new Error(
            `Vector artwork is unavailable for ${key}. Please retry the SVG export.`
          );
        return [key, vector];
      })
    )
  );
}
