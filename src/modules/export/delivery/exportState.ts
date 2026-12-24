import { isValidHexColor, MAX_FEN_LENGTH } from 'problemist';
import { isFairyFEN, MAX_POSITION_LENGTH, validateFEN } from 'problemist/fairy';

import { estimateFileSizes } from '@/lib/platform/imageOptimizer';
import { calculatePositionSurfaceSize } from '@/lib/popeye/compositionCaption';
import {
  type ExportConfig,
  type ExportInfo,
  type ProgressCallback
} from '@/modules/export/render/canvasExporter';

interface ExportState {
  cancelled: boolean;
  paused: boolean;
}

export let exportState: ExportState = {
  cancelled: false,
  paused: false
};

export function cancelExport() {
  exportState.cancelled = true;
  exportState.paused = false;
}

export function pauseExport() {
  exportState.paused = true;
}

export function resumeExport() {
  exportState.paused = false;
}

export function resetExportState() {
  exportState = {
    cancelled: false,
    paused: false
  };
}

export async function waitWhilePaused(): Promise<void> {
  while (exportState.paused && !exportState.cancelled) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

export function checkCancellation() {
  if (exportState.cancelled) {
    throw new Error('Export cancelled');
  }
}

export async function runExport<T>(
  failure: string,
  work: () => Promise<T>
): Promise<T> {
  resetExportState();
  try {
    return await work();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      message === 'Export cancelled' ? message : `${failure}: ${message}`,
      { cause: error }
    );
  } finally {
    resetExportState();
  }
}

export function setProgress(
  onProgress: ProgressCallback | undefined,
  value: number,
  label: string | null
) {
  onProgress?.(value, label);
}

const LARGE_EXPORT_MB = 512;

export function getExportInfo(config: ExportConfig): ExportInfo {
  const { canvasWidth, canvasHeight, effectiveDPI } =
    calculatePositionSurfaceSize(
      config.boardSize,
      config.showCoords,
      config.exportQuality,
      config.showThinFrame ?? false,
      config.fen
    );
  const memoryEstimateMB = Math.round(
    (canvasWidth * canvasHeight * 4) / 1024 / 1024
  );
  return {
    displaySize: `${canvasWidth} × ${canvasHeight}`,
    memoryEstimateMB,
    isLargeExport: memoryEstimateMB > LARGE_EXPORT_MB,
    fileSizeEstimates: estimateFileSizes(canvasWidth, canvasHeight),
    effectiveDPI
  };
}

export function validateExportConfig(config: ExportConfig) {
  const errors: string[] = [];
  if (!config) {
    errors.push('Config is null or undefined');
  } else {
    if (!config.boardSize || config.boardSize < 1) {
      errors.push(`Invalid boardSize: ${config.boardSize}cm (minimum 1cm)`);
    }
    if (!config.fen) {
      errors.push('FEN is missing');
    } else {
      const maxLength = isFairyFEN(config.fen)
        ? MAX_POSITION_LENGTH
        : MAX_FEN_LENGTH;
      if (config.fen.length > maxLength)
        errors.push(`FEN exceeds maximum length of ${maxLength} characters`);
    }
    if (config.fen && !validateFEN(config.fen))
      errors.push('Invalid FEN or Fairy FEN');
    if (!config.lightSquare || !config.darkSquare) {
      errors.push('Square colors are missing');
    } else {
      if (!isValidHexColor(config.lightSquare)) {
        errors.push('lightSquare is not a valid hex color');
      }
      if (!isValidHexColor(config.darkSquare)) {
        errors.push('darkSquare is not a valid hex color');
      }
    }
    if (!config.pieceImages) {
      errors.push('pieceImages is null or undefined');
    } else if (typeof config.pieceImages !== 'object') {
      errors.push(`pieceImages is not an object: ${typeof config.pieceImages}`);
    } else if (Object.keys(config.pieceImages).length === 0) {
      errors.push('pieceImages is empty');
    }
  }
  if (errors.length > 0) {
    throw new Error(`Invalid board state or settings: ${errors.join(', ')}`);
  }
}
