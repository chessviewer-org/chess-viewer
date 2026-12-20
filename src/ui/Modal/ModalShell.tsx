import type React from 'react';
import { memo, useEffect, useRef } from 'react';

import { type LucideIcon, X } from '@/assets/icons';
import { useFocusTrap, useScrollLock } from '@/lib/hooks/useDOM';

import styles from './styles/modal.module.scss';

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  iconTone?: 'accent' | 'muted';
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
    useEffect(() => {
      const dialog = dialogRef.current;
      if (!isOpen || disableBackdropClick || !dialog) return;
      const closeOnEscape = (event: KeyboardEvent) => {
        if (
          event.key !== 'Escape' ||
          event.isComposing ||
          event.defaultPrevented
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      };
      dialog.addEventListener('keydown', closeOnEscape);
      return () => dialog.removeEventListener('keydown', closeOnEscape);
    }, [isOpen, disableBackdropClick, onClose]);

    if (!isOpen) return null;

    return (
      <div className={styles['overlay']}>
        <div
          role="presentation"
          className={styles['backdrop']}
          onClick={disableBackdropClick ? undefined : onClose}
        />
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-shell-title"
          tabIndex={-1}
          className={`${styles['dialog']} ${size === 'md' ? styles['dialogNarrow'] : ''}`}
        >
          <div className={styles['header']}>
            <div className={styles['heading']}>
              {Icon && (
                <Icon
                  className={`${styles['headingIcon']} ${iconTone === 'muted' ? styles['headingIconMuted'] : ''}`}
                  aria-hidden="true"
                />
              )}
              <h3 id="modal-shell-title" className={styles['title']}>
                {title}
              </h3>
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className={styles['closeButton']}
              >
                <X className={styles['closeIconMuted']} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className={styles['body']}>{children}</div>
        </div>
      </div>
    );
  }
);

ModalShell.displayName = 'ModalShell';

export { ModalShell };
