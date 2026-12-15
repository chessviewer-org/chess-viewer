import { memo, useCallback } from 'react';
import { Link, useLocation } from 'wouter';

import { History, ListPlus } from '@/assets/icons';
import styles from '@/components/features/Fen/styles/fen-toolbar.module.scss';
import { MAX_POSITION_LENGTH } from '@/shared/utils/fenParser';
import { isPopeye } from '@/shared/utils/popeye';

import { FENInputField, type NotificationType } from './FENInputField';

interface FenToolbarProps {
  fen: string;
  setFen: (fen: string) => void;
  onNotification?: (message: string, type: NotificationType) => void;
  saveManualFen: (fen: string) => void;
}

export const FenToolbar = memo(function FenToolbar({
  fen,
  setFen,
  onNotification,
  saveManualFen
}: FenToolbarProps) {
  const [, navigate] = useLocation();

  const handleFenChange = useCallback(
    (nextValue: string) => {
      setFen(
        nextValue.length > MAX_POSITION_LENGTH
          ? nextValue.slice(0, MAX_POSITION_LENGTH)
          : nextValue
      );
    },
    [setFen]
  );

  const handleFenBlur = useCallback(() => {
    if (fen.trim()) saveManualFen(fen.trim());
  }, [fen, saveManualFen]);

  const handlePasteFEN = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const rawFen = text.trim();
        const pastedFen =
          rawFen.length > MAX_POSITION_LENGTH
            ? rawFen.slice(0, MAX_POSITION_LENGTH)
            : rawFen;

        setFen(pastedFen);
        saveManualFen(pastedFen);

        if (rawFen.length > MAX_POSITION_LENGTH) {
          onNotification?.(
            `FEN too long — truncated to ${MAX_POSITION_LENGTH} chars`,
            'warning'
          );
        }
      }
    } catch {
      onNotification?.('Failed to paste from clipboard', 'error');
    }
  }, [setFen, saveManualFen, onNotification]);

  return (
    <div className={styles['toolbarContainer']}>
      <div className={styles['toolbarInner']}>
        <div className={styles['toolbarHeader']}>
          <label className={styles['toolbarLabel']}>
            {isPopeye(fen) ? 'Fairy position · Popeye' : 'FEN Notation'}
          </label>
          <div className={styles['toolbarActions']}>
            <Link
              href="/advanced-fen"
              className={styles['actionBtn']}
              aria-label="Advanced FEN Input"
              title="Advanced FEN Input"
            >
              <ListPlus className={styles['actionIcon']} aria-hidden="true" />
              <span className={styles['actionLabel']}>Advanced</span>
            </Link>
            <button
              type="button"
              onClick={() => navigate('/fen-history')}
              className={styles['actionBtn']}
              aria-label="FEN History"
              title="FEN History"
            >
              <History className={styles['actionIcon']} aria-hidden="true" />
              <span className={styles['actionLabel']}>History</span>
            </button>
          </div>
        </div>

        <FENInputField
          fen={fen}
          onChange={handleFenChange}
          onBlur={handleFenBlur}
          onPaste={handlePasteFEN}
          {...(onNotification && { onNotification })}
        />
      </div>
    </div>
  );
});

FenToolbar.displayName = 'FenToolbar';
