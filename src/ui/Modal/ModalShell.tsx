import type React from 'react';
import { memo, useRef } from 'react';

import { type LucideIcon, X } from '@/assets/icons';
import {
  useDialogEscape,
  useFocusTrap,
  useScrollLock
} from '@/lib/hooks/useDOM';
import { t } from '@/lib/language/translate';

import styles from './styles/modal.module.scss';

const ICON_TONES = {
  accent: '',
  muted: styles.headingIconMuted,
  danger: styles.headingIconDanger
};

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  iconTone?: keyof typeof ICON_TONES;
  children: React.ReactNode;
  size?: 'md' | 'lg';
  showCloseButton?: boolean;
  disableBackdropClick?: boolean;
}

const ModalShell = memo(
  ({
    isOpen,
    onClose,
    title,
    icon: Icon,
    iconTone = 'accent',
    children,
    size = 'lg',
    showCloseButton = true,
    disableBackdropClick = false
  }: ModalShellProps) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    useFocusTrap(dialogRef, isOpen);
    useScrollLock(isOpen);
    useDialogEscape(
      dialogRef,
      isOpen,
      disableBackdropClick ? undefined : onClose
    );

    if (!isOpen) return null;

    return (
      <div className={styles.overlay} data-overlay="">
        <div
          role="presentation"
          className={styles.backdrop}
          onClick={disableBackdropClick ? undefined : onClose}
        />
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-shell-title"
          tabIndex={-1}
          className={`${styles.dialog} ${size === 'md' ? styles.dialogNarrow : ''}`}
        >
          <div className={styles.header}>
            <div className={styles.heading}>
              {Icon && (
                <Icon
                  className={`${styles.headingIcon} ${ICON_TONES[iconTone]}`}
                  aria-hidden="true"
                />
              )}
              <h3 id="modal-shell-title" className={styles.title}>
                {title}
              </h3>
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label={t('Close dialog')}
                className={styles.closeButton}
              >
                <X className={styles.closeIconMuted} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className={styles.body}>{children}</div>
        </div>
      </div>
    );
  }
);

ModalShell.displayName = 'ModalShell';

export { ModalShell };
