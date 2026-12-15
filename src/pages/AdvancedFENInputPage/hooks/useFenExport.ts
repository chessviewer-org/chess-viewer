import { useState } from 'react';

import type {
  AdvancedFENInitialProps,
  ExportConfigLike,
  ExportFormat,
  ExportState,
  PositionSettings
} from '@/pages/AdvancedFENInputPage/types';
import { runFormat } from '@/pages/AdvancedFENInputPage/utils/advancedExportHelpers';
import {
  collectBatchEntries,
  type Failure
} from '@/pages/AdvancedFENInputPage/utils/batchExport';
import type { useNotifications } from '@/shared/hooks/useNotifications';
import {
  exportFailureReason,
  isExportCancelled,
  runExportJobs,
  summariseExport
} from '@/shared/utils/exportJobs';
import {
  cancelExport,
  checkCancellation,
  pauseExport,
  resetExportState,
  resumeExport,
  waitWhilePaused
} from '@/shared/utils/exportState';
import { logger } from '@/shared/utils/logger';
import { requestedPieceMap } from '@/shared/utils/pieceRequest';
import { loadExportPieces } from '@/shared/utils/pieceUtils';
import { saveBlob } from '@/shared/utils/saveBlob';
import { zipFiles } from '@/shared/utils/zipFiles';

interface FenExportInput {
  notifier: ReturnType<typeof useNotifications>;
  fens: string[];
  validFens: string[];
  positionSettings: PositionSettings;
  initial: AdvancedFENInitialProps;
  isChained: boolean;
  formats: ExportFormat[];
  exportConfig: ExportConfigLike;
  parsedNames: string[];
  activeFileName: string;
}

const IDLE_STATE: ExportState = {
  isExporting: false,
  progress: 0,
  currentFormat: '',
  status: ''
};

function logFailures(failed: readonly Failure[]) {
  for (const { label, reason } of failed)
    logger.error(`${label} export failed:`, reason);
}

export function useFenExport({
  notifier,
  fens,
  validFens,
  positionSettings,
  initial,
  isChained,
  formats,
  exportConfig,
  parsedNames,
  activeFileName
}: FenExportInput) {
  const [exportState, setExportState] = useState<ExportState>(IDLE_STATE);
  const [isPaused, setIsPaused] = useState(false);

  function begin() {
    resetExportState();
    setIsPaused(false);
    setExportState({
      isExporting: true,
      progress: 0,
      currentFormat: formats[0]!,
      status: 'Preparing'
    });
  }

  function finish() {
    resetExportState();
    setExportState((p) => ({ ...p, isExporting: false, progress: 100 }));
  }

  function notifyError(error: unknown) {
    if (isExportCancelled(error)) {
      notifier.info('Export cancelled');
      return;
    }
    logger.error('Export failed', error);
    notifier.error(`Export failed: ${exportFailureReason(error)}`);
  }

  async function exportActive() {
    if (!formats.length) return;
    begin();
    try {
      const pieceImages = await loadExportPieces(
        exportConfig.pieceStyle,
        requestedPieceMap({ positions: fens })
      );
      const outcome = await runExportJobs(
        formats.map((format, i) => ({
          label: format.toUpperCase(),
          run: async () => {
            await waitWhilePaused();
            checkCancellation();
            await runFormat(
              format,
              { ...exportConfig, pieceImages },
              activeFileName,
              (p) =>
                setExportState({
                  isExporting: true,
                  currentFormat: format,
                  progress: ((i + p / 100) / formats.length) * 100,
                  status: `${i + 1}/${formats.length}`
                })
            );
          }
        }))
      );
      logFailures(outcome.failed);
      const summary = summariseExport(outcome);
      if (summary) notifier[summary.type](summary.message);
    } catch (e) {
      notifyError(e);
    } finally {
      finish();
    }
  }

  async function exportBatch() {
    if (!formats.length) return;
    begin();
    try {
      const { entries, saved, failed } = await collectBatchEntries({
        fens,
        validFens,
        positionSettings,
        initial,
        isChained,
        formats,
        exportConfig,
        parsedNames,
        onProgress: setExportState
      });
      logFailures(failed);
      if (!saved.length) {
        const summary = summariseExport({ done: saved, failed });
        if (summary) notifier.error(summary.message);
        return;
      }
      setExportState({
        isExporting: true,
        progress: 99,
        currentFormat: 'zip',
        status: 'Zipping...'
      });
      saveBlob(await zipFiles(entries), 'chess_batch_export', 'zip');
      const count = failed.length
        ? `${saved.length} of ${saved.length + failed.length} files`
        : `${saved.length} files`;
      const summary = summariseExport(
        { done: [count], failed },
        'saved to chess_batch_export.zip'
      );
      if (summary) notifier[summary.type](summary.message);
    } catch (e) {
      notifyError(e);
    } finally {
      finish();
    }
  }

  return {
    exportState,
    isPaused,
    exportActive,
    exportBatch,
    pause: () => {
      pauseExport();
      setIsPaused(true);
    },
    resume: () => {
      resumeExport();
      setIsPaused(false);
    },
    cancel: () => {
      cancelExport();
      setExportState((p) => ({ ...p, isExporting: false }));
    }
  };
}
