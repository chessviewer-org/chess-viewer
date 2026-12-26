import { changeDPI, type SquarePattern } from 'problemist';

import { t } from '@/lib/language/translate';
import { type FileSizeEstimates } from '@/lib/platform/imageOptimizer';
import { saveBlob } from '@/lib/platform/saveBlob';
import type { BoardMarks } from '@/modules/board/boardMarks';
import { ExplainedError } from '@/modules/export/delivery/exportJobs';
import {
  checkCancellation,
  getExportInfo,
  runExport,
  setProgress,
  validateExportConfig,
  waitWhilePaused
} from '@/modules/export/delivery/exportState';

import { createRasterBlob } from './exportRaster';

export type ProgressCallback = (
  progress: number,
  label?: string | null
) => void;

export interface ExportConfig {
  boardSize: number;
  showCoords: boolean;
  exportQuality: number;
  showThinFrame?: boolean;
  fen: string;
  lightSquare: string;
  darkSquare: string;
  pieceImages: Record<string, HTMLImageElement>;
  flipped: boolean;
  showCoordinateBorder?: boolean;
  squarePattern?: SquarePattern;
  marks?: BoardMarks;
}

export interface ExportInfo {
  displaySize: string;
  memoryEstimateMB: number;
  isLargeExport: boolean;
  fileSizeEstimates: FileSizeEstimates;
  effectiveDPI: number;
}

export async function getRasterBlob(
  config: ExportConfig,
  format: 'png' | 'jpeg',
  onProgress?: ProgressCallback
): Promise<Blob> {
  validateExportConfig(config);
  setProgress(onProgress, 5, t('Preparing'));
  await waitWhilePaused();
  checkCancellation();

  const blob = await createRasterBlob(config, format, onProgress);
  setProgress(onProgress, 85, t('Image encoded'));
  await waitWhilePaused();
  checkCancellation();

  const exportInfo = getExportInfo(config);
  return changeDPI(blob, exportInfo.effectiveDPI, format);
}

function downloadRaster(
  config: ExportConfig,
  fileName: string,
  format: 'png' | 'jpeg',
  extension: string,
  onProgress?: ProgressCallback
): Promise<number> {
  return runExport(`${format.toUpperCase()} export failed`, async () => {
    const blob = await getRasterBlob(config, format, onProgress);
    saveBlob(blob, fileName, extension);
    setProgress(onProgress, 100, t('Done'));
    return blob.size;
  });
}

export function downloadPNG(
  config: ExportConfig,
  fileName: string,
  onProgress?: ProgressCallback
): Promise<number> {
  return downloadRaster(config, fileName, 'png', 'png', onProgress);
}

export function downloadJPEG(
  config: ExportConfig,
  fileName: string,
  onProgress?: ProgressCallback
): Promise<number> {
  return downloadRaster(config, fileName, 'jpeg', 'jpg', onProgress);
}

async function writeClipboardImage(blob: Blob): Promise<void> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write)
    throw new Error('this browser cannot copy images to the clipboard');
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError')
      throw new ExplainedError(
        'the browser blocked clipboard access, click the page and try again',
        { cause: error }
      );
    throw error;
  }
}

export function copyToClipboard(config: ExportConfig): Promise<boolean> {
  return runExport('Copy failed', async () => {
    validateExportConfig(config);
    const blob = await createRasterBlob(config, 'png');
    checkCancellation();
    await writeClipboardImage(blob);
    return true;
  });
}
