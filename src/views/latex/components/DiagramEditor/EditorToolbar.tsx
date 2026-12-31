import type { positionPieceCounts } from 'problemist/fairy';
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
import { type Label, t } from '@/lib/language/translate';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';
import type { BoardView } from '@/views/latex/hooks/useStudioView';

import styles from './styles/diagram-editor.module.scss';

interface EditorToolbarProps {
  number: number;
  total: number;
  previousId: string | null;
  nextId: string | null;
  positionId: string;
  actions: LatexProjectActions;
  counts: ReturnType<typeof positionPieceCounts> | null;
  onBack: () => void;
  view: BoardView;
  onViewChange: (view: BoardView) => void;
}

const VIEWS: readonly [BoardView, Label][] = [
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
  counts,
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
          aria-label={t('Back to all diagrams')}
          title={t('Back to all diagrams')}
        >
          <ArrowLeft aria-hidden="true" />
        </button>
        <h2 id="diagram-editor-title">{t('Diagram {number}', { number })}</h2>
        <span className={styles.total}>{t('of {total}', { total })}</span>
      </div>
      <div className={styles.views} role="group" aria-label={t('Board view')}>
        {VIEWS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={styles.view}
            aria-pressed={view === value}
            onClick={() => onViewChange(value)}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {counts && (
        <p className={styles.pieceCounts}>
          {t('White {white} · Black {black}', {
            white: counts.white,
            black: counts.black
          })}
          {counts.neutral > 0 &&
            ` · ${t('Neutral {neutral}', { neutral: counts.neutral })}`}
        </p>
      )}
      <div className={styles.tools}>
        <div
          className={styles.toolGroup}
          role="group"
          aria-label={t('Navigate diagrams')}
        >
          <button
            type="button"
            className={styles.toolButton}
            disabled={!previousId}
            aria-label={t('Previous diagram')}
            title={t('Previous diagram')}
            onClick={() => previousId && actions.select(previousId)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.toolButton}
            disabled={!nextId}
            aria-label={t('Next diagram')}
            title={t('Next diagram')}
            onClick={() => nextId && actions.select(nextId)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <div
          className={styles.toolGroup}
          role="group"
          aria-label={t('Print order')}
        >
          <button
            type="button"
            className={styles.toolButton}
            disabled={number === 1}
            aria-label={t('Move earlier')}
            title={t('Move earlier')}
            onClick={() => actions.move(positionId, -1)}
          >
            <ChevronDown className={styles.moveEarlier} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.toolButton}
            disabled={number === total}
            aria-label={t('Move later')}
            title={t('Move later')}
            onClick={() => actions.move(positionId, 1)}
          >
            <ChevronDown aria-hidden="true" />
          </button>
        </div>
        <div
          className={styles.toolGroup}
          role="group"
          aria-label={t('Diagram actions')}
        >
          <button
            type="button"
            className={styles.toolButton}
            disabled={total >= LATEX_MAX_POSITIONS}
            aria-label={t('Duplicate diagram')}
            title={t('Duplicate diagram')}
            onClick={() => actions.duplicate(positionId)}
          >
            <Copy aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.toolButton} ${styles.deleteButton}`}
            aria-label={t('Delete diagram')}
            title={t('Delete diagram')}
            onClick={() => actions.remove(positionId)}
          >
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
});
