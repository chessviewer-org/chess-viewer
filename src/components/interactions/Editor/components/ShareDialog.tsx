import { memo, useEffect, useRef } from 'react';

import { Check, Link2, Share2, X } from '@/assets/icons';
import styles from '@/components/interactions/Editor/styles/share-dialog.module.scss';
import { useFocusTrap, useScrollLock } from '@/shared/hooks/useDOM';
import uiStyles from '@/shared/styles/ui.module.scss';
import { isPopeye } from '@/shared/utils/popeye';

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  fen: string;
  positionUrl: string;
  copied: boolean;
  onCopyLink: () => void;
}

export const ShareDialog = memo(function ShareDialog({
  isOpen,
  onClose,
  fen,
  positionUrl,
  copied,
  onCopyLink
}: ShareDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, isOpen);
  useScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="presentation"
      className={uiStyles['modalBackdrop']}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        className={`${uiStyles['modalContainer']} ${styles.dialog}`}
      >
        <div className={styles.header}>
          <h2 id="share-dialog-title" className={styles.title}>
            <Share2 className={styles.titleIcon} aria-hidden="true" />
            Share position
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`${uiStyles['modalCloseBtn']} ${styles.close}`}
            aria-label="Close share dialog"
          >
            <X className={styles.icon} />
          </button>
        </div>

        <div className={styles.position}>
          <div className={styles.field}>
            <span className={styles.label}>Shareable link</span>
            <p className={styles.link}>{positionUrl}</p>
          </div>
          <div className={styles.divider} />
          <div className={styles.field}>
            <span className={styles.label}>
              {isPopeye(fen) ? 'Popeye' : 'FEN'}
            </span>
            <p className={styles.fen}>{fen}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCopyLink}
          className={`${uiStyles['btnPrimary']} ${styles.copyButton}`}
        >
          {copied ? (
            <Check className={styles.icon} aria-hidden="true" />
          ) : (
            <Link2 className={styles.icon} aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy link'}
        </button>

        <p className={styles.hint}>
          Anyone who opens this link will see the position loaded on the board.
        </p>
      </div>
    </div>
  );
});

ShareDialog.displayName = 'ShareDialog';
