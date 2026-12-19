import { memo } from 'react';

import {
  Download,
  Inbox,
  RotateCcw,
  Star,
  Trash2,
  Upload
} from '@/assets/icons';
import { countNoun } from '@/lib/utils/plural';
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
    <div className={styles['toolbar']}>
      <p className={styles['summary']} aria-live="polite">
        {selecting
          ? `${selectedCount} selected`
          : shown === total
            ? countNoun(total, 'position')
            : `${shown} of ${countNoun(total, 'position')}`}
      </p>

      {selecting ? (
        <>
          {!isArchive && (
            <button
              type="button"
              onClick={onFavorite}
              className={styles['action']}
            >
              <Star className={styles['actionIcon']} aria-hidden="true" />
              {allFavorite ? 'Unfavorite' : 'Favorite'}
            </button>
          )}
          {isArchive ? (
            <>
              <button
                type="button"
                onClick={onReactivate}
                className={styles['action']}
              >
                <RotateCcw
                  className={styles['actionIcon']}
                  aria-hidden="true"
                />
                Reactivate
              </button>
              <button
                type="button"
                onClick={onDelete}
                className={`${styles['action']} ${styles['actionDanger']}`}
              >
                <Trash2 className={styles['actionIcon']} aria-hidden="true" />
                Delete
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onArchive}
              className={styles['action']}
            >
              <Inbox className={styles['actionIcon']} aria-hidden="true" />
              Archive
            </button>
          )}
          <button type="button" onClick={onExport} className={styles['action']}>
            <Download className={styles['actionIcon']} aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={onClearSelection}
            className={styles['action']}
          >
            Clear
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={onSelectAll}
            className={styles['action']}
          >
            Select all
          </button>
          <button type="button" onClick={onExport} className={styles['action']}>
            <Download className={styles['actionIcon']} aria-hidden="true" />
            Export
          </button>
          {!isArchive && (
            <button
              type="button"
              onClick={onImport}
              className={styles['action']}
            >
              <Upload className={styles['actionIcon']} aria-hidden="true" />
              Import
            </button>
          )}
        </>
      )}
    </div>
  );
});
