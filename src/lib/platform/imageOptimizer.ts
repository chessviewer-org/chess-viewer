import { boardOutlineWidth, getCoordinateParams } from 'problemist';
import { QUALITY_PRESETS } from 'problemist';

import { logger } from '@/lib/platform/logger';

const CM_PER_INCH = 2.54;
const PRINT_DPI = 300;
const IOS_CANVAS_AREA = 4090 ** 2;

function calculateBoardPixels(
  boardSizeCm: number,
  qualityMultiplier: number
): number {
  return Math.round(
    (boardSizeCm / CM_PER_INCH) * PRINT_DPI * qualityMultiplier
  );
}

export function getMaxCanvasSize(): number {
  if (typeof window === 'undefined') return 32767;
  const { userAgent } = navigator;
  if (userAgent.includes('Safari') && !userAgent.includes('Chrome'))
    return 16384;
  return window.innerWidth <= 768 && window.devicePixelRatio >= 2
    ? 8192
    : 32767;
}

export function getMaxCanvasArea(): number {
  if (typeof window === 'undefined') return Infinity;
  const { userAgent, maxTouchPoints } = navigator;
  const isIos =
    /iPhone|iPad|iPod/.test(userAgent) ||
    (userAgent.includes('Macintosh') && maxTouchPoints > 1);
  return isIos ? IOS_CANVAS_AREA : Infinity;
}

function findQualityPreset(quality: number) {
  return QUALITY_PRESETS.find((preset) => preset.value === quality);
}

export function normalizeExportQuality(quality: number): number {
  return findQualityPreset(quality)?.value ?? 2;
}

export function shouldForceCoordinateBorder(quality: number): boolean {
  return !!findQualityPreset(quality)?.forceCoordinateBorder;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return Math.round(bytes) + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

function calculateExportSize(
  boardSizeCm: number,
  showCoords: boolean,
  exportQuality: number
) {
  const quality = normalizeExportQuality(exportQuality);
  const fullBoard = calculateBoardPixels(boardSizeCm, quality);
  const fullBorder = showCoords ? getCoordinateParams(fullBoard).borderSize : 0;
  const fullSize = Math.round(fullBoard + fullBorder);
  const scaleFactor = Math.min(1, getMaxCanvasSize() / fullSize);
  if (scaleFactor < 1)
    logger.warn(
      `Resolution reduced to ${(scaleFactor * 100).toFixed(1)}% for browser compatibility`
    );
  return {
    scaleFactor,
    boardPixels: Math.round(fullBoard * scaleFactor),
    borderSize: Math.round(fullBorder * scaleFactor),
    effectiveDPI: Math.round(PRINT_DPI * quality * scaleFactor)
  };
}

export interface RenderSurfaceSize {
  boardPixels: number;
  borderSize: number;
  outline: number;
  shouldShowFrame: boolean;
  frameThickness: number;
  framePadding: number;
  canvasWidth: number;
  canvasHeight: number;
  physicalWidthCm: number;
  physicalHeightCm: number;
  physicalBoardSizeCm: number;
  effectiveDPI: number;
  scaleFactor: number;
}

export function calculateRenderSurfaceSize(
  boardSizeCm: number,
  showCoords: boolean,
  exportQuality: number,
  showThinFrame = false
): RenderSurfaceSize {
  const exportSize = calculateExportSize(
    boardSizeCm,
    showCoords,
    exportQuality
  );
  const { borderSize } = exportSize;
  const frameThickness = showThinFrame
    ? Math.max(2, Math.round(exportSize.boardPixels * 0.003))
    : 0;
  const framePadding = showThinFrame ? frameThickness * 2 : 0;
  const outline = boardOutlineWidth(exportSize.boardPixels);
  const canvasSize = Math.round(
    borderSize + exportSize.boardPixels + outline * 2 + framePadding
  );
  const physicalSizeCm = (canvasSize / exportSize.effectiveDPI) * CM_PER_INCH;
  return {
    boardPixels: exportSize.boardPixels,
    borderSize,
    outline,
    shouldShowFrame: showThinFrame,
    frameThickness,
    framePadding,
    canvasWidth: canvasSize,
    canvasHeight: canvasSize,
    physicalWidthCm: physicalSizeCm,
    physicalHeightCm: physicalSizeCm,
    physicalBoardSizeCm: boardSizeCm,
    effectiveDPI: exportSize.effectiveDPI,
    scaleFactor: exportSize.scaleFactor
  };
}

export interface FileSizeEstimates {
  png: string;
  jpeg: string;
  pngBytes: number;
  jpegBytes: number;
}

export function estimateFileSizes(
  width: number,
  height: number
): FileSizeEstimates {
  const scale = Math.sqrt(width * height);
  const pngBytes = Math.round(scale * 90);
  const jpegBytes = Math.round(scale * 55);
  return {
    png: formatFileSize(pngBytes),
    jpeg: formatFileSize(jpegBytes),
    pngBytes,
    jpegBytes
  };
}
