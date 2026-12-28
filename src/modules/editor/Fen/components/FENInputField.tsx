import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { isPopeye } from 'problemist/popeye';
import { memo, useCallback } from 'react';

import { t } from '@/lib/language/translate';
import { useAddToBatch } from '@/modules/editor/Fen/hooks/useAddToBatch';
import {
  type FavoriteStore,
  useFavoriteFen
} from '@/modules/editor/Fen/hooks/useFavoriteFen';
import { useFenDraft } from '@/modules/editor/Fen/hooks/useFenDraft';
import styles from '@/modules/editor/Fen/styles/fen-toolbar.module.scss';

import { FenError } from './FenError';
import { FENInputToolbar } from './FENInputToolbar';

export type NotificationType = 'error' | 'warning' | 'info';

interface FENInputFieldProps extends FavoriteStore {
  fen: string;
  onChange: (fen: string) => void;
  onReplace?: (fen: string) => void;
  onBlur?: () => void;
  onPaste?: () => void;
  onNotification:
    | ((message: string, type: NotificationType) => void)
    | undefined;
  allowBatch?: boolean;
}

export const FENInputField = memo(function FENInputField({
  fen,
  cards,
  setCards,
  onChange,
  onReplace = onChange,
  onBlur,
  onPaste,
  onNotification,
  allowBatch = true
}: FENInputFieldProps) {
  const {
    localFen,
    fenError,
    setDraft,
    handleBlur,
    handleStartPosition,
    handleClearBoard
  } = useFenDraft(fen, onChange, onBlur, onReplace);
  const visibleError = fenError ?? '';

  const { isFavorite, toggleFavorite } = useFavoriteFen({
    fen: localFen,
    cards,
    setCards,
    onNotification
  });
  const batch = useAddToBatch(localFen, onNotification);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        e.key === 'Enter' &&
        (!isPopeye(e.currentTarget.value) || e.ctrlKey || e.metaKey)
      ) {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
    []
  );

  const borderColorClass = visibleError
    ? styles.inputWrapperError
    : styles.inputWrapperNormal;

  return (
    <div className={styles.inputContainer}>
      <div className={`${styles.inputWrapper} ${borderColorClass}`}>
        <FENInputToolbar
          isFavorite={isFavorite}
          onPaste={onPaste}
          onAddToBatch={allowBatch ? batch.toggle : undefined}
          inBatch={batch.inBatch}
          onToggleFavorite={toggleFavorite}
          onStartPosition={handleStartPosition}
          onClearBoard={handleClearBoard}
        />

        <div className={styles.textareaWrapper} data-value={localFen}>
          <textarea
            dir="ltr"
            value={localFen}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            rows={1}
            wrap="soft"
            aria-label={t('FEN notation input')}
            aria-describedby={visibleError ? 'fen-error' : undefined}
            aria-invalid={visibleError ? 'true' : 'false'}
            className={`${styles.textareaField} ${visibleError ? styles.textareaFieldError : ''}`}
            placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
            maxLength={MAX_POSITION_LENGTH}
            spellCheck="false"
            autoComplete="off"
          />
        </div>
      </div>

      <FenError message={visibleError} />
    </div>
  );
});

FENInputField.displayName = 'FENInputField';
