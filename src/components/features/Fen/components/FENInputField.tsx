import { memo, useCallback } from 'react';

import { useAddToBatch } from '@/components/features/Fen/hooks/useAddToBatch';
import { useFavoriteFen } from '@/components/features/Fen/hooks/useFavoriteFen';
import { useFenDraft } from '@/components/features/Fen/hooks/useFenDraft';
import styles from '@/components/features/Fen/styles/fen-toolbar.module.scss';
import { MAX_POSITION_LENGTH } from '@/shared/utils/fenParser';
import { isPopeye } from '@/shared/utils/popeye';

import { FenError } from './FenError';
import { FENInputToolbar } from './FENInputToolbar';

export type NotificationType = 'error' | 'warning' | 'info';

interface FENInputFieldProps {
  fen: string;
  onChange: (fen: string) => void;
  onBlur?: () => void;
  error?: string;
  onPaste?: () => void;
  onNotification?: (message: string, type: NotificationType) => void;
  allowBatch?: boolean;
}

export const FENInputField = memo(
  function FENInputField({
    fen,
    onChange,
    onBlur,
    error: externalError,
    onPaste,
    onNotification,
    allowBatch = true
  }: FENInputFieldProps) {
    const { isFavorite, toggleFavorite } = useFavoriteFen({
      fen,
      onNotification
    });

    const {
      localFen,
      localFenRef,
      fenError,
      setDraft,
      handleBlur,
      handleStartPosition,
      handleClearBoard
    } = useFenDraft(fen, onChange, onBlur);
    const visibleError = fenError || externalError || '';

    const batch = useAddToBatch(localFen, onNotification);

    const handleToggleFavorite = useCallback(
      () => toggleFavorite(localFenRef.current),
      [localFenRef, toggleFavorite]
    );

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
      ? styles['inputWrapperError']
      : styles['inputWrapperNormal'];

    return (
      <div className={styles['inputContainer']}>
        <div className={`${styles['inputWrapper']} ${borderColorClass}`}>
          <FENInputToolbar
            isFavorite={isFavorite}
            onPaste={onPaste}
            onAddToBatch={allowBatch ? batch.toggle : undefined}
            inBatch={batch.inBatch}
            onToggleFavorite={handleToggleFavorite}
            onStartPosition={handleStartPosition}
            onClearBoard={handleClearBoard}
          />

          <div className={styles['textareaWrapper']} data-value={localFen}>
            <textarea
              value={localFen}
              onChange={(event) => setDraft(event.currentTarget.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              rows={1}
              wrap="soft"
              aria-label="FEN notation input"
              aria-describedby={visibleError ? 'fen-error' : undefined}
              aria-invalid={visibleError ? 'true' : 'false'}
              className={`${styles['textareaField']} ${visibleError ? styles['textareaFieldError'] : ''}`}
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
  },
  (prev, next) =>
    prev.fen === next.fen &&
    prev.error === next.error &&
    prev.onBlur === next.onBlur
);

FENInputField.displayName = 'FENInputField';
