import type { SquarePattern } from '@chessviewer-org/chess-viewer';

import { parseFEN } from '@/lib/chess/fenParser';
import { shouldForceCoordinateBorder } from '@/lib/platform/imageOptimizer';
import { saveBlob } from '@/lib/platform/saveBlob';
import { compositionCaptionLayout } from '@/lib/popeye/compositionCaption';
import { isPopeye } from '@/lib/popeye/document';
import { type ChessBoard, isChessBoard } from '@/lib/types';
import { readSquarePattern } from '@/modules/appearance/boardPattern';
import { loadPieceVectors } from '@/modules/export/render/svgPieceVectors';

import { boardGeometry, escapeXmlAttr } from './svgBoardGeometry';
import {
  backdropSVG,
  captionSVG,
  coordinatesSVG,
  defsSVG,
  piecesSVG,
  squaresSVG
} from './svgBoardParts';

export {
  escapeXmlAttr,
  SVG_BOARD_PX,
  SVG_COORD_BORDER_RATIO
} from './svgBoardGeometry';

interface SVGExportConfig {
  boardSize: number;
  showCoords: boolean;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  fen: string;
  pieceImages: Record<string, HTMLImageElement>;
  showCoordinateBorder?: boolean;
  showThinFrame?: boolean;
  exportQuality?: number;
  squarePattern?: SquarePattern;
}

export async function generateBoardSVG(
  config: SVGExportConfig
): Promise<string> {
  const {
    boardSize,
    lightSquare,
    darkSquare,
    flipped,
    fen,
    pieceImages,
    showCoords,
    showCoordinateBorder,
    showThinFrame,
    exportQuality = 1,
    squarePattern = readSquarePattern()
  } = config;
  const hatched = squarePattern === 'hatched';
  const withCoords = !!showCoords;
  const withFrame = !!showThinFrame;
  const withBorder =
    withCoords &&
    (showCoordinateBorder || shouldForceCoordinateBorder(exportQuality));

  const g = boardGeometry(withCoords, withFrame);
  const caption = compositionCaptionLayout(fen, g.boardPx);
  const totalHeight = g.boardCanvasHeight + caption.height;

  const board = parseFEN(fen);
  if (!isChessBoard(board)) {
    throw new Error('Invalid FEN: unable to parse board');
  }
  const typedBoard: ChessBoard = board;
  const vectors = await loadPieceVectors(typedBoard, pieceImages);

  const widthCm = Number((boardSize * (g.totalWidth / g.boardPx)).toFixed(2));
  const heightCm = Number((boardSize * (totalHeight / g.boardPx)).toFixed(2));

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
      `xmlns:xlink="http://www.w3.org/1999/xlink" ` +
      `viewBox="0 0 ${g.totalWidth} ${totalHeight}" ` +
      `width="${widthCm}cm" height="${heightCm}cm" ` +
      `role="img" aria-label="Chess Board Position">` +
      `<title>Chess Board Position</title>`,
    ...(isPopeye(fen)
      ? [`<metadata id="cv-composition">${escapeXmlAttr(fen)}</metadata>`]
      : []),
    ...defsSVG(g, vectors, hatched, lightSquare, darkSquare),
    ...backdropSVG(g, !!withBorder, withFrame),
    ...squaresSVG(g, flipped, hatched, lightSquare, darkSquare),
    ...piecesSVG(g, typedBoard, flipped, hatched),
    ...(withCoords ? coordinatesSVG(g, flipped) : []),
    ...captionSVG(g, caption),
    '</svg>'
  ].join('\n');
}

export async function getSVGBlob(
  config: SVGExportConfig,
  onProgress?: (progress: number, label?: string | null) => void
): Promise<Blob> {
  if (!config) throw new Error('Config is null or undefined');
  if (!config.fen) throw new Error('FEN is missing');
  if (!config.pieceImages || Object.keys(config.pieceImages).length === 0) {
    throw new Error('pieceImages is empty or missing');
  }
  onProgress?.(5, 'Preparing');
  const svgString = await generateBoardSVG(config);
  onProgress?.(80, 'SVG ready');
  return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
}

export async function downloadSVG(
  config: SVGExportConfig,
  fileName: string,
  onProgress?: (progress: number, label?: string | null) => void
): Promise<void> {
  try {
    const blob = await getSVGBlob(config, onProgress);
    saveBlob(blob, fileName, 'svg');
    onProgress?.(100, 'Done');
  } catch (err: unknown) {
    throw new Error(
      `SVG export failed: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err }
    );
  }
}
