import { isFairyFEN } from 'problemist/fairy';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';
import { useCallback, useId, useState } from 'react';

import { Plus } from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { t } from '@/lib/language/translate';
import { useNotifications } from '@/ui/hooks/useNotifications';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { sectionPanelId, sectionTabId } from '@/ui/SectionTabs/sectionIds';
import {
  SectionTabs,
  TabCount,
  TabWarning
} from '@/ui/SectionTabs/SectionTabs';
import { Seo } from '@/ui/Seo';

import { DiagramEditor } from './components/DiagramEditor';
import { DiagramNavigator } from './components/DiagramNavigator';
import { AddDiagramDialog } from './components/DiagramNavigator/AddDiagramDialog';
import { ExportCard } from './components/ExportCard';
import { PreviewPanel } from './components/PreviewPanel';
import { ProjectBar } from './components/ProjectBar';
import { SettingsPanel } from './components/SettingsPanel';
import { useLatexProject } from './hooks/useLatexProject';
import { useStudioFiles } from './hooks/useStudioFiles';
import { useStudioHistoryKeys } from './hooks/useStudioHistoryKeys';
import { useStudioView } from './hooks/useStudioView';
import styles from './styles/latex-page.module.scss';
import type { LatexProject } from './utils/latexProject';

const LatexPage = () => {
  const { view, updateView, resetView } = useStudioView();
  const { tab, editing } = view;
  const { project, build, invalidCount, isFull, canUndo, canRedo, actions } =
    useLatexProject(tab !== 'diagrams');
  useStudioHistoryKeys(actions);
  const { notifications, error, removeNotification } = useNotifications();
  const tabsId = useId();

  const openDiagram = useCallback(
    (id: string) => {
      actions.select(id);
      updateView({ editing: true });
    },
    [actions, updateView]
  );

  const [adding, setAdding] = useState(false);
  const addDiagram = useCallback(() => setAdding(true), []);

  const openProject = useCallback(
    (next: LatexProject) => {
      actions.openProject(next);
      resetView();
    },
    [actions, resetView]
  );

  const files = useStudioFiles({
    project,
    build,
    actions,
    error,
    onOpened: resetView,
    onNew: resetView
  });

  const index = Math.max(
    0,
    project.positions.findIndex((p) => p.id === project.selectedId)
  );
  const selected = project.positions[index];

  return (
    <div className={styles.page}>
      <Seo {...getRouteSeo('/latex')} />
      <div
        className={`page-container ${styles.content}`}
        onBlurCapture={actions.endEdit}
      >
        <ProjectBar
          project={project}
          onOpenProject={openProject}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onSave={files.handleSave}
          onOpen={(file) => void files.handleOpen(file)}
          canNew={project.positions.length > 0}
          onNew={files.handleNew}
        />

        <SectionTabs
          id={tabsId}
          label={t('Studio sections')}
          value={tab}
          onChange={(tab) => updateView({ tab })}
          tabs={[
            {
              id: 'diagrams',
              label: t('Diagrams'),
              badge: <TabCount value={project.positions.length} />
            },
            { id: 'document', label: t('Document') },
            {
              id: 'export',
              label: t('Export'),
              badge: invalidCount > 0 && (
                <TabWarning
                  label={t('{count} left out', { count: invalidCount })}
                />
              )
            }
          ]}
        />

        <div
          role="tabpanel"
          id={sectionPanelId(tabsId, tab)}
          aria-labelledby={sectionTabId(tabsId, tab)}
          className={styles.tabPanel}
        >
          {tab === 'diagrams' && (
            <div className={styles.diagramsWorkspace}>
              <DiagramNavigator
                key={project.id}
                project={project}
                isFull={isFull}
                actions={actions}
                onOpen={openDiagram}
                onAdd={addDiagram}
                hiddenOnMobile={editing && !!selected}
              />
              {selected ? (
                <DiagramEditor
                  position={selected}
                  index={index}
                  total={project.positions.length}
                  previousId={project.positions[index - 1]?.id ?? null}
                  nextId={project.positions[index + 1]?.id ?? null}
                  settings={project.settings}
                  actions={actions}
                  onNotify={error}
                  onBack={() => updateView({ editing: false })}
                  hiddenOnMobile={!editing}
                />
              ) : (
                <section
                  className={styles.emptyEditor}
                  aria-labelledby={`${tabsId}-empty`}
                >
                  <h2 id={`${tabsId}-empty`}>{t('Start your collection')}</h2>
                  <p>
                    {t(
                      'Each diagram carries its own stipulation, credits, twins and solution. Add the first one, then set the layout under Document.'
                    )}
                  </p>
                  <button type="button" onClick={addDiagram}>
                    <Plus aria-hidden="true" />
                    {t('Add diagram')}
                  </button>
                </section>
              )}
            </div>
          )}

          {tab === 'document' && (
            <div className={styles.documentWorkspace}>
              <SettingsPanel
                fairyPosition={project.positions.some((position) =>
                  isFairyFEN(position.fen)
                )}
                settings={project.settings}
                onChange={actions.updateSettings}
              />
              {build && (
                <PreviewPanel
                  build={build}
                  positions={project.positions}
                  settings={project.settings}
                  view={view.preview}
                  onViewChange={(preview) => updateView({ preview })}
                />
              )}
            </div>
          )}

          {tab === 'export' && build && (
            <div className={styles.exportWorkspace}>
              <ExportCard
                build={build}
                total={project.positions.length}
                settings={project.settings}
                fileName={files.fileName}
                downloadName={files.downloadName}
                onFileNameChange={files.setFileName}
                copied={files.copied}
                onCopy={files.handleCopy}
                onDownload={files.handleDownload}
              />
              <PreviewPanel
                build={build}
                positions={project.positions}
                settings={project.settings}
                view={view.preview}
                onViewChange={(preview) => updateView({ preview })}
              />
            </div>
          )}
        </div>
      </div>
      {adding && (
        <AddDiagramDialog
          room={LATEX_MAX_POSITIONS - project.positions.length}
          settings={project.settings}
          actions={actions}
          onAdded={() => updateView({ editing: true })}
          onClose={() => setAdding(false)}
        />
      )}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
};

export default LatexPage;
