import type { ReactNode } from 'react';

import styles from './styles/studio-split.module.scss';

interface StudioSplitProps {
  board: ReactNode;
  panel: ReactNode;
  pageScroll?: boolean;
}

export function StudioSplit({ board, panel, pageScroll }: StudioSplitProps) {
  return (
    <div className={styles.root} data-page-scroll={pageScroll || undefined}>
      <div className={styles.split}>
        <div data-studio="board" className={styles.board}>
          {board}
        </div>
        <div data-studio="panel" className={styles.panel}>
          <div className={styles.panelScroll}>{panel}</div>
        </div>
      </div>
    </div>
  );
}
