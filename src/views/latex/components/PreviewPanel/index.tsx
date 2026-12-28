import { type CSSProperties, memo, useMemo } from 'react';

import { type Label, t } from '@/lib/language/translate';
import { usableFen } from '@/modules/latex/project/fenCheck';
import {
  type BuildResult,
  type StudioPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { Pager } from '@/views/latex/components/controls/Pager';
import type {
  PreviewMode,
  PreviewView
} from '@/views/latex/hooks/useStudioView';
import { previewSheet } from '@/views/latex/utils/layoutFit';

import { type CodeLine, CodePage } from './CodePage';
import { PreviewCard } from './PreviewCard';
import styles from './styles/preview-panel.module.scss';

const CODE_PAGE_LINES = 120;
const VIEWS: ReadonlyArray<{ value: PreviewMode; label: Label }> = [
  { value: 'preview', label: 'Preview' },
  { value: 'code', label: 'Code' }
];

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

  const { columns } = settings;
  const sheet = useMemo(() => previewSheet(settings), [settings]);
  const perPage = columns * sheet.rows;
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
    <section aria-label={t('Document preview')} className={styles.previewPanel}>
      <header className={styles.toolbar}>
        <div
          role="group"
          aria-label={t('Preview or code')}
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
              {t(option.label)}
            </button>
          ))}
        </div>
        <Pager
          page={page}
          pageCount={pageCount}
          label={view === 'preview' ? t('Preview') : t('Code')}
          onChange={setPage}
        />
      </header>

      {build.error ? (
        <p className={styles.empty}>{t('Nothing to show yet.')}</p>
      ) : view === 'preview' ? (
        <div className={styles.previewBody}>
          <div
            className={styles.sheet}
            style={
              {
                '--sheet-width': sheet.widthMm,
                '--sheet-ratio': sheet.heightMm
                  ? `${sheet.widthMm} / ${sheet.heightMm}`
                  : 'auto',
                '--sheet-margin': sheet.marginMm,
                '--sheet-board': sheet.boardMm,
                '--sheet-font': sheet.fontMm,
                '--preview-columns': columns
              } as CSSProperties
            }
          >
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
              <div className={styles.diagrams}>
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
          </div>
          <p className={styles.previewHint}>
            {t(
              'An approximation of the printed page; fonts and spacing come from LaTeX.'
            )}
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
