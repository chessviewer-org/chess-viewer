import { memo } from 'react';

import styles from '@/pages/FENHistoryPage/styles/history-grid.module.scss';

const PLACEHOLDERS = Array.from({ length: 8 }, (_, index) => index);
const SKELETON_BARS = Array.from({ length: 6 }, (_, index) => index);

export const FENHistorySkeleton = memo(function FENHistorySkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading history"
      className={`${styles['grid']} ${styles['loading']}`}
    >
      {PLACEHOLDERS.map((index) => (
        <div key={index} className={styles['skeletonCard']}>
          <div className={styles['skeletonPreview']} />
          <div className={styles['skeletonBody']}>
            {SKELETON_BARS.map((bar) => (
              <div key={bar} className={styles['skeletonBar']} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
});
