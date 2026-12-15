import { type CSSProperties, memo, useMemo } from 'react';

import { Pager } from '@/pages/LatexPage/components/controls/Pager';
import type {
  PreviewMode,
  PreviewView
} from '@/pages/LatexPage/hooks/useStudioView';
import {
  type BuildResult,
  type StudioPosition,
  type StudioSettings,
  usableFen
} from '@/pages/LatexPage/utils/latexProject';

import { type CodeLine, CodePage } from './CodePage';
import { PreviewCard } from './PreviewCard';
import styles from './styles/preview-panel.module.scss';

const CODE_PAGE_LINES = 120;
const VIEWS: ReadonlyArray<{ value: PreviewMode; label: string }> = [
  { value: 'preview', label: 'Preview' },
  { value: 'code', label: 'Code' }
];

function rowsPerPage(columns: number): number {
  return columns === 1 ? 2 : 3;
}

interface PreviewPanelProps {
  build: BuildResult;
  positions: StudioPosition[];
  settings: StudioSettings;
  view: PreviewView;
  onViewChange: (view: PreviewView) => void;
}

export const PreviewPanel = memo(function PreviewPanel({
  build,
  positions,
  settings,
  view: { mode: view, pages },
  onViewChange
}: PreviewPanelProps) {
  const printable = useMemo(
    () => positions.filter((position) => usableFen(position.fen) !== null),
    [positions]
  );
  const lines = useMemo(
    () =>
      view === 'code'
        ? build.code
            .split('\n')
            .map((text, offset): CodeLine => ({ number: offset + 1, text }))
        : [],
    [build.code, view]
  );

  const columns = Math.min(settings.columns, 4);
  const perPage = columns * rowsPerPage(columns);
  const pageCount =
    view === 'preview'
      ? Math.max(1, Math.ceil(printable.length / perPage))
      : Math.max(1, Math.ceil(lines.length / CODE_PAGE_LINES));
  const page = Math.min(pages[view], pageCount - 1);
  const setPage = (next: number) =>
    onViewChange({ mode: view, pages: { ...pages, [view]: next } });

  const titled =
    page === 0 && settings.mode === 'document' && settings.title.trim();

  return (
    <section aria-label="Document preview" className={styles.previewPanel}>
      <header className={styles.toolbar}>
        <div
          role="group"
          aria-label="Preview or code"
          className={styles.viewSwitch}
        >
          {VIEWS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={view === option.value}
              onClick={() => onViewChange({ mode: option.value, pages })}
              className={styles.viewButton}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Pager
          page={page}
          pageCount={pageCount}
          label={view === 'preview' ? 'Preview' : 'Code'}
          onChange={setPage}
        />
      </header>

      {build.error ? (
        <p className={styles.empty}>Nothing to show yet.</p>
      ) : view === 'preview' ? (
        <div className={styles.previewBody}>
          <div className={styles.paper}>
            {titled && (
              <header className={styles.documentHeading}>
                <p className={styles.documentTitle}>{settings.title}</p>
                {settings.documentAuthor.trim() && (
                  <p className={styles.documentAuthor}>
                    {settings.documentAuthor}
                  </p>
                )}
              </header>
            )}
            <div
              className={styles.diagrams}
              style={{ '--preview-columns': columns } as CSSProperties}
            >
              {printable
                .slice(page * perPage, (page + 1) * perPage)
                .map((position, offset) => (
                  <PreviewCard
                    key={position.id}
                    position={position}
                    number={page * perPage + offset + 1}
                    settings={settings}
                  />
                ))}
            </div>
          </div>
          <p className={styles.previewHint}>
            An approximation of the printed page; fonts and spacing come from
            LaTeX.
          </p>
        </div>
      ) : (
        <CodePage
          lines={lines.slice(
            page * CODE_PAGE_LINES,
            (page + 1) * CODE_PAGE_LINES
          )}
          gutter={String(lines.length).length}
        />
      )}
    </section>
  );
});
