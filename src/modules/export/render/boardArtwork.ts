import {
  assertBoardArtwork,
  getPieceKey,
  waitForPieceImage
} from '@/lib/pieces/pieceArtwork';
import type { ChessBoard } from '@/lib/types';

const ARTWORK_TIMEOUT_MS = 10_000;

type PieceImages = Record<string, HTMLImageElement>;

export function presentPieceKeys(board: ChessBoard): Set<string> {
  const keys = new Set<string>();
  for (const row of board)
    for (const cell of row) {
      const key = getPieceKey(cell);
      if (key) keys.add(key);
    }
  return keys;
}

export async function prepareArtwork(
  board: ChessBoard,
  keys: Set<string>,
  pieceImages: PieceImages
) {
  await Promise.all(
    [...keys].map((key) => {
      const image = pieceImages[key];
      return image
        ? waitForPieceImage(image, ARTWORK_TIMEOUT_MS)
        : Promise.resolve();
    })
  );
  assertBoardArtwork(board, pieceImages);
}
