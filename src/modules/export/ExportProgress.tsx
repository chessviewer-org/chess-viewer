import { memo, useEffect, useState } from 'react';

import { FileImage, Pause, Play, XCircle } from '@/assets/icons';
import {
  type FileSizeEstimates,
  formatFileSize
} from '@/lib/platform/imageOptimizer';
import { getExportInfo } from '@/modules/export/delivery/exportState';
import {
  type ExportConfig,
  type ExportInfo
} from '@/modules/export/render/canvasExporter';
import { ModalShell } from '@/ui/Modal/ModalShell';
import uiStyles from '@/ui/styles/ui.module.scss';

import styles from './styles/export-progress.module.scss';

interface ExportProgressProps {
  isExporting: boolean;
  progress: number;
  currentFormat: string | null;
  config: ExportConfig | null;
  statusText?: string;
  onClose?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
  isPaused?: boolean;
  actualBytes?: number | null;
}

export const ExportProgress = memo(function ExportProgress({
  isExporting,
  progress,
  currentFormat,
  config,
  statusText,
  onClose,
  onPause,
  onResume,
  onCancel,
  isPaused,
  actualBytes
}: ExportProgressProps) {
  const [displayProgress, setDisplayProgress] = useState(0);

  useEffect(() => {
    if (!isExporting || isPaused) return;
    const interval = setInterval(() => {
      setDisplayProgress((prev) => {
        if (prev >= progress) return progress;
        const diff = progress - prev;
        const increment = Math.max(2, Math.min(10, diff / 3));
        return Math.min(progress, prev + increment);
      });
    }, 50);
    return () => clearInterval(interval);
  }, [progress, isExporting, isPaused]);

  useEffect(() => {
    if (!isExporting) return;
    return () => setDisplayProgress(0);
  }, [isExporting]);

  if (!isExporting) return null;

  const format = (currentFormat || 'png') as keyof FileSizeEstimates;
  let exportInfo: ExportInfo | null = null;
  try {
    exportInfo = config ? getExportInfo(config) : null;
  } catch {
    exportInfo = null;
  }

  const estimatedSize = exportInfo
    ? exportInfo.fileSizeEstimates[format] ||
      exportInfo.fileSizeEstimates['png']
    : '';
  const fileSizeText =
    actualBytes !== null && actualBytes !== undefined
      ? `File size: ${formatFileSize(actualBytes)}`
      : `File size estimate: ~${estimatedSize}`;

  return (
    <ModalShell
      isOpen={isExporting}
      onClose={onClose || (() => {})}
      title={`Exporting ${String(format).toUpperCase()}`}
      icon={FileImage}
      iconTone="muted"
      size="md"
      showCloseButton={!!onClose}
      disableBackdropClick={true}
    >
      <div className={styles['body']}>
        <p className={styles['status']}>
          {isPaused ? 'Paused' : statusText || 'Creating image...'}
        </p>

        {exportInfo && (
          <div className={styles['details']}>
            <div>Resolution: {exportInfo.displaySize}</div>
            <div>{fileSizeText}</div>
            {exportInfo.isLargeExport && (
              <div className={styles['warning']}>
                Large export (RAM: {exportInfo.memoryEstimateMB} MB). May take
                longer.
              </div>
            )}
          </div>
        )}

        <div className={styles['progress']}>
          <div
            className={styles['track']}
            role="progressbar"
            aria-valuenow={displayProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={styles['bar']}
              style={{
                width: `${displayProgress}%`
              }}
            ></div>
          </div>
          <p className={styles['percent']}>
            {Math.round(displayProgress)}% complete
          </p>
        </div>

        <div className={styles['actions']}>
          {onPause && onResume && (
            <button
              type="button"
              onClick={isPaused ? onResume : onPause}
              className={`${uiStyles['btnSecondary']} ${styles['actionButton']}`}
              aria-label={isPaused ? 'Resume export' : 'Pause export'}
            >
              {isPaused ? (
                <>
                  <Play
                    className={styles['icon']}
                    strokeWidth={2.5}
                    fill="currentColor"
                    aria-hidden="true"
                  />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause
                    className={styles['icon']}
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={styles['cancelButton']}
              aria-label="Cancel export"
            >
              <XCircle
                className={styles['icon']}
                strokeWidth={2.5}
                aria-hidden="true"
              />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
});

ExportProgress.displayName = 'ExportProgress';
