import { memo, useCallback, useEffect, useRef, useState } from 'react';

import {
  Check,
  Copy,
  Cpu,
  Download,
  Redo2,
  Repeat2,
  Share2,
  Undo2
} from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/editor/styles/command-bar.module.scss';
import { classNames } from '@/ui/classNames';
import { Link } from '@/ui/Link';

const COPIED_FEEDBACK_MS = 1500;

interface CommandBarProps {
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onFlip: () => void;
  onCopyImage: () => Promise<boolean>;
  onShare: () => void;
  onDownload: () => void;
  onToggleAnalysis: () => void;
  analysisOpen: boolean;
  analysisPanelId: string;
}

function Divider() {
  return <span className={styles.divider} aria-hidden="true" />;
}

export const CommandBar = memo(function CommandBar({
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onFlip,
  onCopyImage,
  onShare,
  onDownload,
  onToggleAnalysis,
  analysisOpen,
  analysisPanelId
}: CommandBarProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const handleCopy = useCallback(async () => {
    if (!(await onCopyImage())) return;
    clearTimeout(copiedTimer.current);
    setCopied(true);
    copiedTimer.current = setTimeout(
      () => setCopied(false),
      COPIED_FEEDBACK_MS
    );
  }, [onCopyImage]);

  return (
    <div className={styles.bar}>
      <div className={styles.group}>
        {!analysisOpen && (
          <>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className={styles.button}
              title={t('Undo (Ctrl+Z)')}
              aria-label={t('Undo last change')}
            >
              <Undo2 className={styles.icon} />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className={styles.button}
              title={t('Redo (Ctrl+Y)')}
              aria-label={t('Redo last change')}
            >
              <Redo2 className={styles.icon} />
            </button>

            <Divider />
          </>
        )}

        <button
          type="button"
          onClick={onFlip}
          className={styles.button}
          title={t('Flip board (F)')}
          aria-label={t('Flip board orientation')}
        >
          <Repeat2 className={styles.icon} />
        </button>
      </div>

      <div className={styles.group}>
        <button
          type="button"
          onClick={onToggleAnalysis}
          className={classNames(styles.button, analysisOpen && styles.active)}
          title={t('Computer analysis')}
          aria-label={t('Computer analysis')}
          aria-pressed={analysisOpen}
          aria-expanded={analysisOpen}
          aria-controls={analysisPanelId}
        >
          <Cpu className={styles.icon} />
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className={classNames(styles.button, copied && styles.success)}
          title={copied ? t('Copied') : t('Copy image')}
          aria-label={
            copied
              ? t('Board image copied')
              : t('Copy board image to clipboard')
          }
        >
          {copied ? (
            <Check className={`${styles.icon} ${styles.checkIcon}`} />
          ) : (
            <Copy className={styles.icon} />
          )}
        </button>
        <button
          type="button"
          onClick={onShare}
          className={styles.button}
          title={t('Share')}
          aria-label={t('Share board')}
        >
          <Share2 className={styles.icon} />
        </button>

        <Divider />

        <Link
          href="/export"
          onClick={onDownload}
          className={`${styles.button} ${styles.primary}`}
          title={t('Download / Export')}
          aria-label={t('Download or export board')}
        >
          <Download className={styles.icon} />
        </Link>
      </div>
    </div>
  );
});
