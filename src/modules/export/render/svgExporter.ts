import type { SquarePattern } from 'problemist';
import { parseFEN } from 'problemist/fairy';
import { isPopeye } from 'problemist/popeye';

import { t } from '@/lib/language/translate';
import { shouldForceCoordinateBorder } from '@/lib/platform/imageOptimizer';
import { saveBlob } from '@/lib/platform/saveBlob';
import { compositionCaptionLayout } from '@/lib/popeye/compositionCaption';
import { type ChessBoard, isChessBoard } from '@/lib/types';
import { readSquarePattern } from '@/modules/appearance/boardPattern';
import type { BoardMarks } from '@/modules/board/boardMarks';
import {
  checkCancellation,
  runExport,
  waitWhilePaused
} from '@/modules/export/delivery/exportState';
import { loadPieceVectors } from '@/modules/export/render/svgPieceVectors';

import { boardGeometry, escapeXmlAttr } from './svgBoardGeometry';
import {
  backdropSVG,
  captionSVG,
  coordinatesSVG,
  defsSVG,
  outlineSVG,
  piecesSVG,
  squaresSVG
} from './svgBoardParts';
import { marksSVG } from './svgMarks';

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
  marks?: BoardMarks;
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
    squarePattern = readSquarePattern(),
    marks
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
    ...piecesSVG(g, typedBoard, vectors, flipped, hatched),
    ...(hatched ? [outlineSVG(g)] : []),
    ...(marks ? marksSVG(g, marks, flipped) : []),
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
  onProgress?.(5, t('Preparing'));
  const svgString = await generateBoardSVG(config);
  onProgress?.(80, t('SVG ready'));
  return new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
}

export function downloadSVG(
  config: SVGExportConfig,
  fileName: string,
  onProgress?: (progress: number, label?: string | null) => void
): Promise<void> {
  return runExport('SVG export failed', async () => {
    const blob = await getSVGBlob(config, onProgress);
    await waitWhilePaused();
    checkCancellation();
    saveBlob(blob, fileName, 'svg');
    onProgress?.(100, t('Done'));
  });
}
