import { memo, type ReactNode, useRef } from 'react';

import { X } from '@/assets/icons';
import {
  useDialogEscape,
  useFocusTrap,
  useScrollLock
} from '@/lib/hooks/useDom';
import { t } from '@/lib/language/translate';
import { CopyField } from '@/modules/editor/components/CopyField';
import styles from '@/modules/editor/styles/share-dialog.module.scss';
import uiStyles from '@/ui/styles/ui.module.scss';

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  positionUrl: string;
  copied: boolean;
  onCopyLink: () => void;
  children?: ReactNode;
}

export const ShareDialog = memo(function ShareDialog({
  isOpen,
  onClose,
  positionUrl,
  copied,
  onCopyLink,
  children
}: ShareDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, isOpen);
  useScrollLock(isOpen);
  useDialogEscape(dialogRef, isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      role="presentation"
      className={uiStyles.modalBackdrop}
      data-overlay=""
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        tabIndex={-1}
        className={`${uiStyles.modalContainer} ${styles.dialog}`}
      >
        <div className={styles.header}>
          <h2 id="share-dialog-title" className={styles.title}>
            {t('Share position')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`${uiStyles.modalCloseBtn} ${styles.close}`}
            aria-label={t('Close share dialog')}
          >
            <X className={styles.icon} />
          </button>
        </div>

        <CopyField
          label={t('Shareable link')}
          hint={t(
            'Anyone who opens this link will see the position loaded on the board.'
          )}
          value={positionUrl}
          action={t('Copy link')}
          copied={copied}
          onCopy={onCopyLink}
        />
        {children}
      </div>
    </div>
  );
});
