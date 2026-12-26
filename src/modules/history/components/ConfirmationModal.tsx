import { memo } from 'react';

import { AlertTriangle } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/history/styles/confirmation-modal.module.scss';
import { Checkbox } from '@/ui/Checkbox';
import { ModalShell } from '@/ui/Modal/ModalShell';
import uiStyles from '@/ui/styles/ui.module.scss';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText: string;
  doNotAskAgain: boolean;
  onDoNotAskAgainChange: (checked: boolean) => void;
}

export const ConfirmationModal = memo(function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  doNotAskAgain,
  onDoNotAskAgainChange
}: ConfirmationModalProps) {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={AlertTriangle}
      iconTone="danger"
      size="md"
    >
      <p className={styles.message}>{message}</p>
      <div className={styles.optOut}>
        <Checkbox
          checked={doNotAskAgain}
          onChange={(event) =>
            onDoNotAskAgainChange(event.currentTarget.checked)
          }
          label={t('Do not show this again')}
        />
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          onClick={onClose}
          className={uiStyles.btnSecondary}
        >
          {t('Cancel')}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={uiStyles.btnDanger}
        >
          {confirmText}
        </button>
      </div>
    </ModalShell>
  );
});
ConfirmationModal.displayName = 'ConfirmationModal';
