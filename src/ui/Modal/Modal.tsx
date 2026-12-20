import type React from 'react';
import { memo, useRef } from 'react';

import { AlertTriangle, Info, X, XCircle } from '@/assets/icons';
import { useFocusTrap, useScrollLock } from '@/lib/hooks/useDOM';

import styles from './styles/modal.module.scss';

export type ModalType = 'warning' | 'info' | 'danger';

interface ModalProps {
  isOpen: boolean;
  title: string;
  message?: string;
  children?: React.ReactNode;
  type?: ModalType;
  onConfirm: () => void;
  onCancel: () => void;
}

const Modal = memo(
  ({
    isOpen,
    title,
    message,
    children,
    type = 'info',
    onConfirm,
    onCancel
  }: ModalProps) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    useFocusTrap(dialogRef, isOpen);
    useScrollLock(isOpen);

    const icons = {
      info: <Info className={styles['alertIconInfo']} aria-hidden="true" />,
      warning: (
        <AlertTriangle
          className={styles['alertIconWarning']}
          aria-hidden="true"
        />
      ),
      danger: (
        <XCircle className={styles['alertIconDanger']} aria-hidden="true" />
      )
    };

    const buttonStyles = {
      info: styles['confirmInfo'],
      warning: styles['confirmWarning'],
      danger: styles['confirmDanger']
    };

    if (!isOpen) return null;

    return (
      <div className={`${styles['overlay']} ${styles['alertOverlay']}`}>
        <div
          role="presentation"
          className={styles['backdrop']}
          onClick={onCancel}
        />
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          aria-describedby="modal-description"
          className={styles['alertDialog']}
        >
          <div className={styles['alertBody']}>
            <div className={styles['alertHeader']}>
              <div className={styles['alertIconWrap']}>{icons[type]}</div>
              <div className={styles['alertContent']}>
                <h3 id="modal-title" className={styles['alertTitle']}>
                  {title}
                </h3>
                <div id="modal-description" className={styles['alertMessage']}>
                  {children ?? message}
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close dialog"
                className={styles['dismissButton']}
              >
                <X className={styles['closeIcon']} aria-hidden="true" />
              </button>
            </div>

            <div className={styles['alertActions']}>
              <button
                type="button"
                onClick={onCancel}
                className={styles['cancelButton']}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`${styles['confirmButton']} ${buttonStyles[type]}`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

Modal.displayName = 'Modal';

export { Modal };
