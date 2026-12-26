import { memo } from 'react';

import {
  Download,
  Inbox,
  RotateCcw,
  Star,
  Trash2,
  Upload
} from '@/assets/icons';
import { t, tCount } from '@/lib/language/translate';
import styles from '@/modules/history/styles/history-toolbar.module.scss';

type HistoryTab = 'active' | 'favorites' | 'archive';

interface HistoryToolbarProps {
  activeTab: HistoryTab;
  total: number;
  shown: number;
  selectedCount: number;
  allFavorite: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onFavorite: () => void;
  onArchive: () => void;
  onReactivate: () => void;
  onDelete: () => void;
  onExport: () => void;
  onImport: () => void;
}

export const HistoryToolbar = memo(function HistoryToolbar({
  activeTab,
  total,
  shown,
  selectedCount,
  allFavorite,
  onSelectAll,
  onClearSelection,
  onFavorite,
  onArchive,
  onReactivate,
  onDelete,
  onExport,
  onImport
}: HistoryToolbarProps) {
  const selecting = selectedCount > 0;
  const isArchive = activeTab === 'archive';

  return (
    <div className={styles.toolbar}>
      <p className={styles.summary} aria-live="polite">
        {selecting
          ? t('{count} selected', { count: selectedCount })
          : shown === total
            ? tCount('{count} position', '{count} positions', total)
            : t('{shown} of {total}', {
                shown,
                total: tCount('{count} position', '{count} positions', total)
              })}
      </p>

      {selecting ? (
        <>
          {!isArchive && (
            <button
              type="button"
              onClick={onFavorite}
              className={styles.action}
            >
              <Star className={styles.actionIcon} aria-hidden="true" />
              {allFavorite ? t('Unfavorite') : t('Favorite')}
            </button>
          )}
          {isArchive ? (
            <>
              <button
                type="button"
                onClick={onReactivate}
                className={styles.action}
              >
                <RotateCcw className={styles.actionIcon} aria-hidden="true" />
                {t('Reactivate')}
              </button>
              <button
                type="button"
                onClick={onDelete}
                className={`${styles.action} ${styles.actionDanger}`}
              >
                <Trash2 className={styles.actionIcon} aria-hidden="true" />
                {t('Delete')}
              </button>
            </>
          ) : (
            <button type="button" onClick={onArchive} className={styles.action}>
              <Inbox className={styles.actionIcon} aria-hidden="true" />
              {t('Archive')}
            </button>
          )}
          <button type="button" onClick={onExport} className={styles.action}>
            <Download className={styles.actionIcon} aria-hidden="true" />
            {t('Export')}
          </button>
          <button
            type="button"
            onClick={onClearSelection}
            className={styles.action}
          >
            {t('Clear')}
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={onSelectAll} className={styles.action}>
            {t('Select all')}
          </button>
          <button type="button" onClick={onExport} className={styles.action}>
            <Download className={styles.actionIcon} aria-hidden="true" />
            {t('Export')}
          </button>
          {!isArchive && (
            <button type="button" onClick={onImport} className={styles.action}>
              <Upload className={styles.actionIcon} aria-hidden="true" />
              {t('Import')}
            </button>
          )}
        </>
      )}
    </div>
  );
});
