import { cellName, parseCellCode } from '@/lib/chess/boardCells';
import { parseNamedCell } from '@/lib/chess/fairyCells';
import { parseFEN } from '@/lib/chess/fenParser';
import type { ChessBoard } from '@/lib/types';

export function getPieceKey(fenPiece: string): string | null {
  if (!fenPiece) return null;
  const named = parseNamedCell(fenPiece);
  if (named)
    return named.definition.glyph
      ? named.color + named.definition.glyph
      : `${named.color}@${named.walk}`;
  if (parseCellCode(fenPiece)) return fenPiece;
  const isWhite = fenPiece === fenPiece.toUpperCase();
  return (isWhite ? 'w' : 'b') + fenPiece.toUpperCase();
}

export function boardImagesReady(
  fen: string,
  pieceImages: Record<string, HTMLImageElement>
): boolean {
  try {
    return parseFEN(fen)
      .flat()
      .every((cell) => {
        const key = getPieceKey(cell ?? '');
        const img = key ? pieceImages[key] : null;
        return !key || (!!img && img.complete && img.naturalWidth > 0);
      });
  } catch {
    return true;
  }
}

export function assertBoardArtwork(
  board: ChessBoard,
  images: Record<string, HTMLImageElement>
): void {
  for (const cell of board.flat()) {
    const key = getPieceKey(cell);
    if (!key) continue;
    const image = images[key];
    if (!image?.complete || !image.naturalWidth) {
      throw new Error(
        `The ${cellName(cell)} artwork could not be loaded. Check your internet connection and try again.`
      );
    }
  }
}

export function waitForPieceImage(
  img: HTMLImageElement,
  timeoutMs = 2000
): Promise<void> {
  if (!img || img.complete) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timeout);
      img.removeEventListener('load', done);
      img.removeEventListener('error', done);
      resolve();
    };
    const timeout = setTimeout(done, timeoutMs);
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
}
