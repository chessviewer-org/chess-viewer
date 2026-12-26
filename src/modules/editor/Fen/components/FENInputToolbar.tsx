import { memo } from 'react';

import {
  Check,
  Clipboard,
  Eraser,
  Plus,
  RotateCcw,
  Star
} from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/editor/Fen/styles/fen-toolbar.module.scss';

interface FENInputToolbarProps {
  isFavorite: boolean;
  onPaste?: (() => void) | undefined;
  onAddToBatch?: (() => void) | undefined;
  inBatch: boolean;
  onToggleFavorite: () => void;

  onStartPosition: () => void;

  onClearBoard: () => void;
}

const GroupDivider = () => (
  <span className={styles.groupDivider} aria-hidden="true" />
);

export const FENInputToolbar = memo(function FENInputToolbar({
  isFavorite,
  onPaste,
  onAddToBatch,
  inBatch,
  onToggleFavorite,
  onStartPosition,
  onClearBoard
}: FENInputToolbarProps) {
  const AddIcon = inBatch ? Check : Plus;
  return (
    <div className={styles.inputToolbarContainer}>
      <div className={styles.btnGroup}>
        <button
          onClick={onPaste}
          disabled={!onPaste}
          className={`${styles.toolbarBtnBase} ${styles.toolbarBtnNeutral}`}
          title={t('Paste FEN from clipboard')}
          aria-label={t('Paste FEN from clipboard')}
          type="button"
        >
          <Clipboard className={styles.toolbarBtnIcon} aria-hidden="true" />
          <span className={styles.srOnly}>{t('Paste')}</span>
        </button>
      </div>

      <GroupDivider />

      <div className={styles.btnGroup}>
        {onAddToBatch && (
          <button
            onClick={onAddToBatch}
            className={`${styles.toolbarBtnBase} ${
              inBatch ? styles.toolbarBtnAdded : styles.toolbarBtnNeutral
            }`}
            title={
              inBatch ? t('Remove from batch') : t('Add to batch (no redirect)')
            }
            aria-label={t('Add to batch')}
            aria-pressed={inBatch}
            type="button"
          >
            <AddIcon className={styles.toolbarBtnIcon} aria-hidden="true" />
            <span className={styles.toggleLabel} data-longest={t('Added')}>
              {inBatch ? t('Added') : t('Add')}
            </span>
          </button>
        )}

        <button
          onClick={onToggleFavorite}
          className={`${styles.toolbarBtnBase} ${
            isFavorite
              ? styles.toolbarBtnFavoriteActive
              : styles.toolbarBtnNeutral
          }`}
          title={
            isFavorite ? t('Remove from favorites') : t('Add to favorites')
          }
          aria-label={
            isFavorite
              ? t('Saved, remove from favorites')
              : t('Save to favorites')
          }
          type="button"
        >
          <Star
            className={styles.toolbarBtnIcon}
            fill={isFavorite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span className={styles.buttonLabel}>
            <span className={styles.toggleLabel} data-longest={t('Saved')}>
              {isFavorite ? t('Saved') : t('Save')}
            </span>
          </span>
        </button>
      </div>

      <GroupDivider />

      <div className={styles.btnGroup}>
        <button
          onClick={onStartPosition}
          className={`${styles.toolbarBtnBase} ${styles.toolbarBtnNeutral}`}
          title={t('Load the starting position')}
          aria-label={t('Reset to starting position')}
          type="button"
        >
          <RotateCcw className={styles.toolbarBtnIcon} aria-hidden="true" />
          <span>{t('Reset')}</span>
        </button>

        <button
          onClick={onClearBoard}
          className={`${styles.toolbarBtnBase} ${styles.toolbarBtnClear}`}
          title={t('Clear the board (empty position)')}
          aria-label={t('Clear board')}
          type="button"
        >
          <Eraser className={styles.toolbarBtnIcon} aria-hidden="true" />
          <span>{t('Clear')}</span>
        </button>
      </div>
    </div>
  );
});

FENInputToolbar.displayName = 'FENInputToolbar';
