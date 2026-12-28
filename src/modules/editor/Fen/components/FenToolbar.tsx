import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { isPopeye } from 'problemist/popeye';
import { memo, useCallback } from 'react';

import { History, ListPlus } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import type { FavoriteStore } from '@/modules/editor/Fen/hooks/useFavoriteFen';
import styles from '@/modules/editor/Fen/styles/fen-toolbar.module.scss';
import { Link } from '@/ui/Link';

import { FENInputField, type NotificationType } from './FENInputField';

interface FenToolbarProps extends FavoriteStore {
  fen: string;
  setFen: (fen: string) => void;
  replaceFen: (fen: string) => void;
  onNotification?: (message: string, type: NotificationType) => void;
  saveManualFen: (fen: string) => void;
}

export const FenToolbar = memo(function FenToolbar({
  fen,
  setFen,
  replaceFen,
  cards,
  setCards,
  onNotification,
  saveManualFen
}: FenToolbarProps) {
  const navigate = useNavigate();

  const handleFenChange = useCallback(
    (nextValue: string) => {
      setFen(nextValue.slice(0, MAX_POSITION_LENGTH));
    },
    [setFen]
  );

  const handleFenBlur = useCallback(() => {
    if (fen.trim()) saveManualFen(fen.trim());
  }, [fen, saveManualFen]);

  const handlePasteFEN = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        const rawFen = text.trim();
        const pastedFen = rawFen.slice(0, MAX_POSITION_LENGTH);

        setFen(pastedFen);
        saveManualFen(pastedFen);

        if (rawFen.length > MAX_POSITION_LENGTH) {
          onNotification?.(
            t('FEN too long — truncated to {limit} chars', {
              limit: MAX_POSITION_LENGTH
            }),
            'warning'
          );
        }
      }
    } catch {
      onNotification?.(t('Failed to paste from clipboard'), 'error');
    }
  }, [setFen, saveManualFen, onNotification]);

  return (
    <div className={styles.toolbarContainer}>
      <div className={styles.toolbarInner}>
        <div className={styles.toolbarHeader}>
          <label className={styles.toolbarLabel}>
            {isPopeye(fen) ? t('Fairy position · Popeye') : t('FEN Notation')}
          </label>
          <div className={styles.toolbarActions}>
            <Link
              href="/advanced-fen"
              className={styles.actionBtn}
              aria-label={t('Advanced FEN Input')}
              title={t('Advanced FEN Input')}
            >
              <ListPlus className={styles.actionIcon} aria-hidden="true" />
              <span className={styles.actionLabel}>{t('Advanced')}</span>
            </Link>
            <button
              type="button"
              onClick={() => navigate('/fen-history')}
              className={styles.actionBtn}
              aria-label={t('FEN History')}
              title={t('FEN History')}
            >
              <History className={styles.actionIcon} aria-hidden="true" />
              <span className={styles.actionLabel}>{t('History')}</span>
            </button>
          </div>
        </div>

        <FENInputField
          fen={fen}
          cards={cards}
          setCards={setCards}
          onChange={handleFenChange}
          onReplace={replaceFen}
          onBlur={handleFenBlur}
          onPaste={handlePasteFEN}
          onNotification={onNotification}
        />
      </div>
    </div>
  );
});

FenToolbar.displayName = 'FenToolbar';
