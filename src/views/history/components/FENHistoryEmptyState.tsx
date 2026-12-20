import type React from 'react';
import { memo } from 'react';

import { Clock } from '@/assets/icons';
import { type TabType } from '@/views/history/hooks/useFENHistoryPage';
import styles from '@/views/history/styles/history-grid.module.scss';

interface FENHistoryEmptyStateProps {
  activeTab: TabType;
}

export const FENHistoryEmptyState: React.FC<FENHistoryEmptyStateProps> = memo(
  ({ activeTab }) => {
    return (
      <div className={styles['empty']}>
        <Clock className={styles['emptyIcon']} />
        <p className={styles['emptyTitle']}>
          {activeTab === 'archive'
            ? 'No archived positions yet'
            : activeTab === 'favorites'
              ? 'No favorite positions yet'
              : 'No FEN history yet'}
        </p>
        <p className={styles['emptyHint']}>
          {activeTab === 'archive'
            ? 'Positions older than 90 days are automatically archived'
            : activeTab === 'favorites'
              ? 'Star positions to mark them as favorites'
              : 'Load FEN positions to build your history'}
        </p>
      </div>
    );
  }
);

FENHistoryEmptyState.displayName = 'FENHistoryEmptyState';
