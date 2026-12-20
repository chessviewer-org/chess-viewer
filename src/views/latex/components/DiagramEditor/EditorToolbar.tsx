import { LATEX_MAX_POSITIONS } from 'problemist/latex';
import { memo } from 'react';

import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Trash2
} from '@/assets/icons';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';

import styles from './styles/diagram-editor.module.scss';

interface EditorToolbarProps {
  number: number;
  total: number;
  previousId: string | null;
  nextId: string | null;
  positionId: string;
  actions: LatexProjectActions;
  onBack: () => void;
  view: BoardView;
  onViewChange: (view: BoardView) => void;
}

export type BoardView = 'edit' | 'print';

const VIEWS: readonly [BoardView, string][] = [
  ['edit', 'Edit'],
  ['print', 'Print']
];

export const EditorToolbar = memo(function EditorToolbar({
  number,
  total,
  previousId,
  nextId,
  positionId,
  actions,
  onBack,
  view,
  onViewChange
}: EditorToolbarProps) {
  return (
    <header className={styles.toolbar}>
      <div className={styles.identity}>
        <button
          type="button"
          onClick={onBack}
          className={`${styles.toolButton} ${styles.backButton}`}
          aria-label="Back to all diagrams"
          title="Back to all diagrams"
        >
          <ArrowLeft aria-hidden="true" />
        </button>
        <h2 id="diagram-editor-title">Diagram {number}</h2>
        <span className={styles.total}>of {total}</span>
      </div>
      <div className={styles.views} role="group" aria-label="Board view">
        {VIEWS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={styles.view}
            aria-pressed={view === value}
            onClick={() => onViewChange(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.tools}>
        <div
          className={styles.toolGroup}
          role="group"
          aria-label="Navigate diagrams"
        >
          <button
            type="button"
            className={styles.toolButton}
            disabled={!previousId}
            aria-label="Previous diagram"
            title="Previous diagram"
            onClick={() => previousId && actions.select(previousId)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.toolButton}
            disabled={!nextId}
            aria-label="Next diagram"
            title="Next diagram"
            onClick={() => nextId && actions.select(nextId)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <div className={styles.toolGroup} role="group" aria-label="Print order">
          <button
            type="button"
            className={styles.toolButton}
            disabled={number === 1}
            aria-label="Move earlier"
            title="Move earlier"
            onClick={() => actions.move(positionId, -1)}
          >
            <ChevronDown className={styles.moveEarlier} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.toolButton}
            disabled={number === total}
            aria-label="Move later"
            title="Move later"
            onClick={() => actions.move(positionId, 1)}
          >
            <ChevronDown aria-hidden="true" />
          </button>
        </div>
        <div
          className={styles.toolGroup}
          role="group"
          aria-label="Diagram actions"
        >
          <button
            type="button"
            className={styles.toolButton}
            disabled={total >= LATEX_MAX_POSITIONS}
            aria-label="Duplicate diagram"
            title="Duplicate diagram"
            onClick={() => actions.duplicate(positionId)}
          >
            <Copy aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.toolButton} ${styles.deleteButton}`}
            aria-label="Delete diagram"
            title="Delete diagram"
            onClick={() => actions.remove(positionId)}
          >
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
});
