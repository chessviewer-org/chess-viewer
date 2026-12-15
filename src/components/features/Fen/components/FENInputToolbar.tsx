import { memo } from 'react';

import {
  Check,
  Clipboard,
  Eraser,
  Plus,
  RotateCcw,
  Star
} from '@/assets/icons';
import styles from '@/components/features/Fen/styles/fen-toolbar.module.scss';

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
  <span className={styles['groupDivider']} aria-hidden="true" />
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
    <div className={styles['inputToolbarContainer']}>
      <div className={styles['btnGroup']}>
        <button
          onClick={onPaste}
          disabled={!onPaste}
          className={`${styles['toolbarBtnBase']} ${styles['toolbarBtnNeutral']}`}
          title="Paste FEN from clipboard"
          aria-label="Paste FEN from clipboard"
          type="button"
        >
          <Clipboard
            className={styles['toolbarBtnIcon']}
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span className={styles['srOnly']}>Paste</span>
        </button>
      </div>

      <GroupDivider />

      <div className={styles['btnGroup']}>
        {onAddToBatch && (
          <button
            onClick={onAddToBatch}
            className={`${styles['toolbarBtnBase']} ${
              inBatch ? styles['toolbarBtnAdded'] : styles['toolbarBtnNeutral']
            }`}
            title={inBatch ? 'Remove from batch' : 'Add to batch (no redirect)'}
            aria-label="Add to batch"
            aria-pressed={inBatch}
            type="button"
          >
            <AddIcon
              className={styles['toolbarBtnIcon']}
              strokeWidth={2.5}
              aria-hidden="true"
            />
            <span className={styles['toggleLabel']} data-longest="Added">
              {inBatch ? 'Added' : 'Add'}
            </span>
          </button>
        )}

        <button
          onClick={onToggleFavorite}
          className={`${styles['toolbarBtnBase']} ${
            isFavorite
              ? styles['toolbarBtnFavoriteActive']
              : styles['toolbarBtnNeutral']
          }`}
          title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-label={
            isFavorite ? 'Saved, remove from favorites' : 'Save to favorites'
          }
          type="button"
        >
          <Star
            className={styles['toolbarBtnIcon']}
            strokeWidth={2.5}
            fill={isFavorite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span className={styles['buttonLabel']}>
            <span className={styles['toggleLabel']} data-longest="Saved">
              {isFavorite ? 'Saved' : 'Save'}
            </span>
          </span>
        </button>
      </div>

      <GroupDivider />

      <div className={styles['btnGroup']}>
        <button
          onClick={onStartPosition}
          className={`${styles['toolbarBtnBase']} ${styles['toolbarBtnNeutral']}`}
          title="Load the starting position"
          aria-label="Reset to starting position"
          type="button"
        >
          <RotateCcw
            className={styles['toolbarBtnIcon']}
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span>Reset</span>
        </button>

        <button
          onClick={onClearBoard}
          className={`${styles['toolbarBtnBase']} ${styles['toolbarBtnClear']}`}
          title="Clear the board (empty position)"
          aria-label="Clear board"
          type="button"
        >
          <Eraser
            className={styles['toolbarBtnIcon']}
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span>Clear</span>
        </button>
      </div>
    </div>
  );
});

FENInputToolbar.displayName = 'FENInputToolbar';
