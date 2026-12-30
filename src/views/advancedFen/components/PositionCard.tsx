import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { memo, useId, useMemo } from 'react';

import {
  AlertCircle,
  Check,
  Clipboard,
  Copy,
  Star,
  Trash2
} from '@/assets/icons';
import { useCopyToClipboard } from '@/lib/hooks/useDom';
import { t, tCount } from '@/lib/language/translate';
import { classNames } from '@/ui/classNames';
import styles from '@/views/advancedFen/styles/positions-tab.module.scss';
import {
  normalizePositionInput,
  popeyeSummary,
  POSITION_FORMAT_LABELS,
  positionFormat
} from '@/views/advancedFen/utils/positionModel';

interface PositionCardProps {
  fen: string;
  index: number;
  wide: boolean;
  error: string | undefined;
  duplicate: boolean;
  favorite: boolean;
  pasted: boolean;
  removable: boolean;
  onUpdateFen: (index: number, value: string) => void;
  onRemoveFen: (index: number) => void;
  onToggleFavorite: (fen: string) => void;
  onPasteFen: (index: number) => void;
}

export const PositionCard = memo(function PositionCard({
  fen,
  index,
  wide,
  error,
  duplicate,
  favorite,
  pasted,
  removable,
  onUpdateFen,
  onRemoveFen,
  onToggleFavorite,
  onPasteFen
}: PositionCardProps) {
  const format = positionFormat(fen);
  const valid = format !== null && !error;
  const messageId = useId();
  const [copied, copy] = useCopyToClipboard();
  const message = duplicate || error ? messageId : undefined;
  const summary = useMemo(
    () => (valid && format === 'popeye' ? popeyeSummary(fen) : null),
    [fen, format, valid]
  );

  return (
    <div
      className={wide ? `${styles.card} ${styles.wide}` : styles.card}
      data-state={duplicate ? 'duplicate' : undefined}
    >
      <div className={styles.cardHeader}>
        <div className={styles.cardTitle}>
          <span className={styles.index}>{index + 1}</span>
          <span className={styles.label}>
            {t('Position {number}', { number: index + 1 })}
          </span>
          {format && (
            <span
              className={classNames(
                styles.validity,
                error && styles.validityError
              )}
              role="img"
              aria-label={error ? t('Invalid position') : t('Valid position')}
            />
          )}
          {valid && (
            <span className={styles.format}>
              {POSITION_FORMAT_LABELS[format]}
            </span>
          )}
        </div>
        <div className={styles.tools}>
          {valid && (
            <button
              type="button"
              onClick={() => onToggleFavorite(fen)}
              className={styles.favorite}
              aria-pressed={favorite}
              aria-label={t('Toggle favorite')}
            >
              <Star
                className={styles.toolIcon}
                fill={favorite ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          )}
          {fen && (
            <button
              type="button"
              onClick={() => copy(fen)}
              className={styles.tool}
              aria-label={t('Copy position {number}', { number: index + 1 })}
              title={t('Copy to clipboard')}
            >
              {copied ? (
                <Check className={styles.doneIcon} aria-hidden="true" />
              ) : (
                <Copy className={styles.toolIcon} aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onPasteFen(index)}
            className={styles.tool}
            aria-label={t('Paste into position {number}', {
              number: index + 1
            })}
            title={t('Paste from clipboard')}
          >
            {pasted ? (
              <Check className={styles.doneIcon} aria-hidden="true" />
            ) : (
              <Clipboard className={styles.toolIcon} aria-hidden="true" />
            )}
          </button>
          {removable && (
            <button
              type="button"
              onClick={() => onRemoveFen(index)}
              className={styles.remove}
              aria-label={t('Remove position {number}', { number: index + 1 })}
              title={t('Remove this position')}
            >
              <Trash2 className={styles.toolIcon} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <textarea
        rows={2}
        value={fen}
        aria-label={t('Position {number}', { number: index + 1 })}
        aria-invalid={message ? true : undefined}
        aria-describedby={message}
        onChange={(event) =>
          onUpdateFen(index, normalizePositionInput(event.target.value))
        }
        onKeyDown={(event) => {
          if (event.key === 'Enter' && format !== 'popeye')
            event.preventDefault();
        }}
        spellCheck="false"
        autoCapitalize="off"
        autoComplete="off"
        placeholder={t('Paste FEN, Fairy FEN or a Popeye problem…')}
        maxLength={MAX_POSITION_LENGTH}
        className={styles.input}
        data-state={duplicate ? 'duplicate' : error ? 'error' : undefined}
      />
      {summary && (
        <ul className={styles.summary} aria-label={t('Popeye problem summary')}>
          {summary.stipulation && (
            <li className={styles.summaryStrong}>{summary.stipulation}</li>
          )}
          {summary.conditions.map((condition) => (
            <li key={condition}>{condition}</li>
          ))}
          <li>{tCount('{count} piece', '{count} pieces', summary.pieces)}</li>
          {summary.twins > 0 && (
            <li>{tCount('{count} twin', '{count} twins', summary.twins)}</li>
          )}
          <li>{summary.language}</li>
        </ul>
      )}
      {error && !duplicate && (
        <div
          id={messageId}
          className={`${styles.message} ${styles.errorMessage}`}
        >
          <AlertCircle className={styles.messageIcon} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {duplicate && (
        <div
          id={messageId}
          className={`${styles.message} ${styles.warningMessage}`}
        >
          <AlertCircle className={styles.messageIcon} aria-hidden="true" />
          <span>
            {t(
              'This position is already in another slot, so the change was not applied.'
            )}
          </span>
        </div>
      )}
    </div>
  );
});
