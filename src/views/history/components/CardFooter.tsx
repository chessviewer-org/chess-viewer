import { CalendarDays, Clock, Inbox, Star, Trash2 } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/views/history/styles/history-card.module.scss';

import type { FenHistoryEntry } from './historyCardTypes';

interface Props {
  entry: FenHistoryEntry;
  archived: boolean;
  timestamp: number | undefined;
  formatDate: (ts: number) => string;
  formatTime: (ts: number) => string;
  onReactivate: (id: number) => void;
  onDelete: (id: number) => void;
  onLoad: (fen: string) => void;
  onToggleFavorite: (id: number) => void;
}

export function CardFooter({
  entry,
  archived,
  timestamp,
  formatDate,
  formatTime,
  onReactivate,
  onDelete,
  onLoad,
  onToggleFavorite
}: Props) {
  return (
    <div className={styles.footer}>
      {timestamp !== undefined && (
        <div className={styles.timestamp}>
          <span className={styles.timestampPart}>
            <CalendarDays className={styles.timestampIcon} aria-hidden="true" />
            {formatDate(timestamp)}
          </span>
          <span className={styles.timestampPart}>
            <Clock className={styles.timestampIcon} aria-hidden="true" />
            {formatTime(timestamp)}
          </span>
        </div>
      )}

      {archived ? (
        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => onReactivate(entry.id)}
            className={styles.primaryAction}
          >
            {t('Reactivate')}
          </button>
          <button
            type="button"
            onClick={() => onDelete(entry.id)}
            className={styles.deleteAction}
            aria-label={t('Delete')}
          >
            <Trash2 className={styles.actionIcon} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => onLoad(entry.fen)}
            className={`${styles.primaryAction} ${styles.loadAction}`}
          >
            {t('Load')}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(entry.id)}
            className={styles.favoriteAction}
            aria-pressed={entry.isFavorite}
            aria-label={
              entry.isFavorite
                ? t('Remove from favorites')
                : t('Add to favorites')
            }
          >
            <Star
              className={styles.actionIcon}
              fill={entry.isFavorite ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => onDelete(entry.id)}
            className={styles.archiveAction}
            aria-label={t('Archive')}
          >
            <Inbox className={styles.actionIcon} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
