import { memo, useEffect, useState } from 'react';

import { FileImage, Pause, Play, XCircle } from '@/assets/icons';
import { t } from '@/lib/language/translate';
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
    ? exportInfo.fileSizeEstimates[format] || exportInfo.fileSizeEstimates.png
    : '';
  const fileSizeText =
    actualBytes !== null && actualBytes !== undefined
      ? t('File size: {size}', { size: formatFileSize(actualBytes) })
      : t('File size estimate: ~{size}', { size: estimatedSize });

  return (
    <ModalShell
      isOpen={isExporting}
      onClose={onClose || (() => {})}
      title={t('Exporting {format}', { format: String(format).toUpperCase() })}
      icon={FileImage}
      iconTone="muted"
      size="md"
      showCloseButton={!!onClose}
      disableBackdropClick={true}
    >
      <div className={styles.body}>
        <p className={styles.status}>
          {isPaused ? t('Paused') : statusText || t('Creating image...')}
        </p>

        {exportInfo && (
          <div className={styles.details}>
            <div>
              {t('Resolution: {size}', { size: exportInfo.displaySize })}
            </div>
            <div>{fileSizeText}</div>
            {exportInfo.isLargeExport && (
              <div className={styles.warning}>
                {t('Large export (RAM: {memory} MB). May take longer.', {
                  memory: exportInfo.memoryEstimateMB
                })}
              </div>
            )}
          </div>
        )}

        <div className={styles.progress}>
          <div
            className={styles.track}
            role="progressbar"
            aria-valuenow={displayProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={styles.bar}
              style={{
                width: `${displayProgress}%`
              }}
            ></div>
          </div>
          <p className={styles.percent}>
            {t('{percent}% complete', { percent: Math.round(displayProgress) })}
          </p>
        </div>

        <div className={styles.actions}>
          {onPause && onResume && (
            <button
              type="button"
              onClick={isPaused ? onResume : onPause}
              className={`${uiStyles.btnSecondary} ${styles.actionButton}`}
              aria-label={isPaused ? t('Resume export') : t('Pause export')}
            >
              {isPaused ? (
                <>
                  <Play
                    className={styles.icon}
                    strokeWidth={2.5}
                    fill="currentColor"
                    aria-hidden="true"
                  />
                  <span>{t('Resume')}</span>
                </>
              ) : (
                <>
                  <Pause
                    className={styles.icon}
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>{t('Pause')}</span>
                </>
              )}
            </button>
          )}

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={styles.cancelButton}
              aria-label={t('Cancel export')}
            >
              <XCircle
                className={styles.icon}
                strokeWidth={2.5}
                aria-hidden="true"
              />
              <span>{t('Cancel')}</span>
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
});

ExportProgress.displayName = 'ExportProgress';
