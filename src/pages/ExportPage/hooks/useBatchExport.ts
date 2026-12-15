import { useRef } from 'react';

import type { BatchExportOverrides } from '@/pages/ExportPage/utils/exportPageTypes';
import type { ExportConfig } from '@/shared/utils/canvasExporter';
import { deliverExportFiles } from '@/shared/utils/exportDelivery';
import {
  DEFAULT_EXPORT_FILE_NAME,
  DEFAULT_EXPORT_FOLDER_NAME,
  exportFailureReason,
  type ExportPackaging,
  FORMAT_EXTENSIONS,
  isExportCancelled,
  runExportJobs,
  summariseExport
} from '@/shared/utils/exportJobs';
import {
  checkCancellation,
  resetExportState,
  waitWhilePaused
} from '@/shared/utils/exportState';
import { shouldForceCoordinateBorder } from '@/shared/utils/imageOptimizer';
import { logger } from '@/shared/utils/logger';
import { requestedPieceMap } from '@/shared/utils/pieceRequest';
import { loadExportPieces } from '@/shared/utils/pieceUtils';
import { toSafeName } from '@/shared/utils/safeFileName';
import {
  chooseFolderLocation,
  type ExportFile
} from '@/shared/utils/saveToFolder';

import type { ExportFormat } from './useExportWizard';

interface BatchExportOptions {
  fen: string;
  pieceStyle: string;
  boardSize: number;
  exportQuality: number;
  showCoords: boolean;
  showCoordinateBorder: boolean;
  showThinFrame: boolean;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  notify: {
    error: (msg: string) => void;
    info: (msg: string) => void;
    warning: (msg: string) => void;
  };
}

export function useBatchExport(opts: BatchExportOptions) {
  const exporting = useRef(false);

  const handleBatchExport = async (
    formats: readonly ExportFormat[],
    fileNames: string[],
    overrides?: BatchExportOverrides,
    packaging: ExportPackaging = { zip: false }
  ) => {
    if (exporting.current) return;
    exporting.current = true;
    resetExportState();

    try {
      const folder =
        packaging.folder === undefined
          ? undefined
          : toSafeName(packaging.folder, DEFAULT_EXPORT_FOLDER_NAME);
      const location =
        folder !== undefined && !packaging.zip
          ? await chooseFolderLocation()
          : undefined;
      const { getFormatBlob } =
        await import('@/pages/ExportPage/utils/formatBlob');
      const quality = overrides?.exportQuality ?? opts.exportQuality;
      const config: ExportConfig = {
        fen: opts.fen,
        boardSize: overrides?.boardSize ?? opts.boardSize,
        showCoords: opts.showCoords,
        showCoordinateBorder:
          shouldForceCoordinateBorder(quality) || opts.showCoordinateBorder,
        showThinFrame: opts.showThinFrame,
        lightSquare: opts.lightSquare,
        darkSquare: opts.darkSquare,
        flipped: opts.flipped,
        exportQuality: quality,
        pieceImages: await loadExportPieces(
          opts.pieceStyle,
          requestedPieceMap({ positions: opts.fen })
        )
      };
      const outcome = await runExportJobs(
        formats.map((format, i) => ({
          label: format.toUpperCase(),
          run: async (): Promise<ExportFile> => {
            await waitWhilePaused();
            checkCancellation();
            const blob = await getFormatBlob(format, config);
            return {
              name: toSafeName(fileNames[i] ?? '', DEFAULT_EXPORT_FILE_NAME),
              extension: FORMAT_EXTENSIONS[format]!,
              blob
            };
          }
        }))
      );
      for (const { label, reason } of outcome.failed)
        logger.error(`${label} export failed:`, reason);
      await deliverExportFiles(outcome.results, packaging, folder, location);
      const summary = summariseExport(outcome);
      if (summary) opts.notify[summary.type](summary.message);
    } catch (err) {
      if (isExportCancelled(err)) opts.notify.info('Export cancelled');
      else {
        logger.error('Export failed:', err);
        opts.notify.error(`Export failed: ${exportFailureReason(err)}`);
      }
    } finally {
      exporting.current = false;
    }
  };

  return handleBatchExport;
}
