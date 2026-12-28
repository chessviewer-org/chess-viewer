import { useRef, useState } from 'react';

import { t, tCount } from '@/lib/language/translate';
import { loadExportPieces } from '@/lib/pieces/pieceLoader';
import { requestedPieceMap } from '@/lib/pieces/pieceRequest';
import { logger } from '@/lib/platform/logger';
import { saveBlob } from '@/lib/platform/saveBlob';
import { zipFiles } from '@/lib/zip/zipFiles';
import {
  exportFailureReason,
  isExportCancelled,
  runExportJobs,
  summariseExport
} from '@/modules/export/delivery/exportJobs';
import {
  cancelExport,
  checkCancellation,
  pauseExport,
  resetExportState,
  resumeExport,
  waitWhilePaused
} from '@/modules/export/delivery/exportState';
import type { useNotifications } from '@/ui/hooks/useNotifications';
import type {
  AdvancedFENInitialProps,
  ExportConfigLike,
  ExportFormat,
  ExportState,
  PositionSettings
} from '@/views/advancedFen/types';
import { runFormat } from '@/views/advancedFen/utils/advancedExportHelpers';
import {
  collectBatchEntries,
  type Failure
} from '@/views/advancedFen/utils/batchExport';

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

interface ExportRun {
  cancelled: boolean;
  finished: Promise<void>;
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

  const latestRun = useRef<ExportRun>({
    cancelled: false,
    finished: Promise.resolve()
  });

  function notifyError(error: unknown) {
    if (isExportCancelled(error)) {
      notifier.info(t('Export cancelled'));
      return;
    }
    logger.error('Export failed', error);
    notifier.error(
      t('Export failed: {reason}', { reason: exportFailureReason(error) })
    );
  }

  function start(
    work: (report: (state: ExportState) => void) => Promise<void>
  ) {
    const [firstFormat] = formats;
    if (!firstFormat) return Promise.resolve();
    const previous = latestRun.current.finished;
    const run: ExportRun = { cancelled: false, finished: previous };
    const isShown = () => latestRun.current === run && !run.cancelled;
    latestRun.current = run;
    setIsPaused(false);
    setExportState({
      isExporting: true,
      progress: 0,
      currentFormat: firstFormat,
      status: t('Preparing')
    });
    run.finished = (async () => {
      await previous;
      resetExportState();
      if (run.cancelled) cancelExport();
      try {
        checkCancellation();
        await work((state) => {
          if (isShown()) setExportState(state);
        });
      } catch (error) {
        notifyError(error);
      } finally {
        if (isShown())
          setExportState((p) => ({ ...p, isExporting: false, progress: 100 }));
      }
    })();
    return run.finished;
  }

  const exportActive = () =>
    start(async (report) => {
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
                report({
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
    });

  const exportBatch = () =>
    start(async (report) => {
      const { entries, saved, failed } = await collectBatchEntries({
        fens,
        validFens,
        positionSettings,
        initial,
        isChained,
        formats,
        exportConfig,
        parsedNames,
        onProgress: report
      });
      logFailures(failed);
      if (saved.length === 0) {
        const summary = summariseExport({ done: saved, failed });
        if (summary) notifier.error(summary.message);
        return;
      }
      report({
        isExporting: true,
        progress: 99,
        currentFormat: 'zip',
        status: t('Zipping...')
      });
      const zip = await zipFiles(entries);
      checkCancellation();
      saveBlob(zip, 'chess_batch_export', 'zip');
      const count =
        failed.length > 0
          ? t('{shown} of {total}', {
              shown: saved.length,
              total: tCount(
                '{count} file',
                '{count} files',
                saved.length + failed.length
              )
            })
          : tCount('{count} file', '{count} files', saved.length);
      const summary = summariseExport(
        { done: [count], failed },
        'chess_batch_export.zip'
      );
      if (summary) notifier[summary.type](summary.message);
    });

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
      latestRun.current.cancelled = true;
      cancelExport();
      setExportState((p) => ({ ...p, isExporting: false }));
    }
  };
}
