import { LATEX_MAX_POSITIONS, LATEX_PACKAGE_META } from 'problemist/latex';
import { memo, useId, useRef, useState } from 'react';

import { Plus, Search, X } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type { LatexProject } from '@/modules/latex/project/projectModel';
import { Checkbox } from '@/ui/Checkbox';
import { BulkActions } from '@/views/latex/components/BulkActions';
import { Pager } from '@/views/latex/components/controls/Pager';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';

import { DiagramRow } from './DiagramRow';
import { PAGE_SIZE, useDiagramList } from './hooks/useDiagramList';
import styles from './styles/diagram-navigator.module.scss';

interface DiagramNavigatorProps {
  project: LatexProject;
  isFull: boolean;
  actions: LatexProjectActions;
  onOpen: (id: string) => void;
  onAdd: () => void;
  hiddenOnMobile: boolean;
}

export const DiagramNavigator = memo(function DiagramNavigator({
  project,
  isFull,
  actions,
  onOpen,
  onAdd,
  hiddenOnMobile
}: DiagramNavigatorProps) {
  const [query, setQuery] = useState('');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const checked = project.positions
    .filter((position) => checkedIds.includes(position.id))
    .map((position) => position.id);
  const toggle = (id: string) =>
    setCheckedIds((ids) =>
      ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]
    );
  const search = useRef<HTMLInputElement>(null);
  const id = useId();

  const { matches, shown, page, pageCount, goToPage } = useDiagramList(
    project,
    query
  );

  const clearSearch = () => {
    setQuery('');
    search.current?.focus();
  };

  return (
    <section
      className={styles.navigator}
      data-mobile-hidden={hiddenOnMobile || undefined}
      aria-labelledby={`${id}-title`}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id={`${id}-title`}>{t('Diagrams')}</h2>
          <span className={styles.count}>
            {project.positions.length}
            <span> / {LATEX_MAX_POSITIONS}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setQuery('');
            onAdd();
          }}
          disabled={isFull}
          className={styles.addButton}
        >
          <Plus aria-hidden="true" />
          {t('Add diagram')}
        </button>
      </header>

      <div className={styles.searchArea}>
        <div className={styles.searchField}>
          <label htmlFor={`${id}-search`} className={styles.srOnly}>
            {t('Search diagrams')}
          </label>
          <Search className={styles.searchIcon} aria-hidden="true" />
          <input
            ref={search}
            id={`${id}-search`}
            type="search"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Search diagrams…')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') clearSearch();
            }}
          />
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              className={styles.iconButton}
              aria-label={t('Clear search')}
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className={styles.listHeading}>
        <Checkbox
          checked={
            matches.length > 0 &&
            matches.every(({ position }) => checked.includes(position.id))
          }
          onChange={(event) =>
            setCheckedIds(
              event.target.checked
                ? [
                    ...new Set([
                      ...checked,
                      ...matches.map(({ position }) => position.id)
                    ])
                  ]
                : checked.filter(
                    (id) => !matches.some(({ position }) => position.id === id)
                  )
            )
          }
          label={query ? t('Select results') : t('Select all')}
          disabled={matches.length === 0}
        />
        <span role="status" aria-live="polite">
          {checked.length > 0
            ? t('{count} selected', { count: checked.length })
            : query && t('{count} found', { count: matches.length })}
        </span>
        {checked.length > 0 && (
          <button type="button" onClick={() => setCheckedIds([])}>
            {t('Clear selection')}
          </button>
        )}
      </div>
      <BulkActions
        ids={checked}
        room={LATEX_MAX_POSITIONS - project.positions.length}
        canFlip={LATEX_PACKAGE_META[project.settings.latexPackage].supportsFlip}
        actions={actions}
        onClear={() => setCheckedIds([])}
      />
      <div className={styles.listArea}>
        {project.positions.length === 0 ? (
          <div className={styles.empty}>
            <Plus aria-hidden="true" />
            <p>{t('No diagrams yet')}</p>
            <span>
              {t(
                'Add a position, paste a list of FENs or bring positions in from your history.'
              )}
            </span>
          </div>
        ) : shown.length === 0 ? (
          <div className={styles.empty}>
            <Search aria-hidden="true" />
            <p>{t('No diagrams found')}</p>
            <span>{t('Try another author, stipulation or FEN.')}</span>
            <button type="button" onClick={clearSearch}>
              {t('Clear search')}
            </button>
          </div>
        ) : (
          <ol
            className={styles.list}
            aria-label={t('Diagrams')}
            start={page * PAGE_SIZE + 1}
          >
            {shown.map(({ position, index }) => (
              <DiagramRow
                key={position.id}
                position={position}
                index={index}
                checked={checked.includes(position.id)}
                onCheck={toggle}
                selected={position.id === project.selectedId}
                settings={project.settings}
                onSelect={onOpen}
              />
            ))}
          </ol>
        )}
      </div>
      <div className={styles.listFooter}>
        <Pager
          page={page}
          pageCount={pageCount}
          label={t('Diagram list')}
          onChange={goToPage}
        />
      </div>
    </section>
  );
});
