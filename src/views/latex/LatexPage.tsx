import { LATEX_MAX_POSITIONS } from 'problemist/latex';
import { Suspense, useCallback, useId, useState } from 'react';

import { Plus } from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { t } from '@/lib/language/translate';
import type { LatexProject } from '@/modules/latex/project/projectModel';
import { useNotifications } from '@/ui/hooks/useNotifications';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { sectionPanelId, sectionTabId } from '@/ui/SectionTabs/sectionIds';
import {
  SectionTabs,
  TabCount,
  TabWarning
} from '@/ui/SectionTabs/SectionTabs';
import { Seo } from '@/ui/Seo';

import { DiagramNavigator } from './components/DiagramNavigator/DiagramNavigator';
import { ProjectBar } from './components/ProjectBar/ProjectBar';
import { useLatexProject } from './hooks/useLatexProject';
import { useStudioFiles } from './hooks/useStudioFiles';
import { useStudioHistoryKeys } from './hooks/useStudioHistoryKeys';
import { type PreviewView, useStudioView } from './hooks/useStudioView';
import {
  addDiagramDialog,
  diagramEditor,
  documentWorkspace,
  exportWorkspace
} from './studioPanels';
import styles from './styles/latex-page.module.scss';

const { Component: AddDiagramDialog } = addDiagramDialog;
const { Component: DiagramEditor } = diagramEditor;
const { Component: DocumentWorkspace } = documentWorkspace;
const { Component: ExportWorkspace } = exportWorkspace;

function LatexPage() {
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

  const showPreview = useCallback(
    (preview: PreviewView) => updateView({ preview }),
    [updateView]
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
          tabs={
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
          }
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onSave={files.handleSave}
          onOpen={(file) => void files.handleOpen(file)}
          canNew={project.positions.length > 0}
          onNew={files.handleNew}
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
                <Suspense fallback={null}>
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
                </Suspense>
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

          <Suspense fallback={null}>
            {tab === 'document' && build && (
              <DocumentWorkspace
                project={project}
                build={build}
                actions={actions}
                view={view.preview}
                onViewChange={showPreview}
              />
            )}
            {tab === 'export' && build && (
              <ExportWorkspace
                project={project}
                build={build}
                files={files}
                view={view.preview}
                onViewChange={showPreview}
              />
            )}
          </Suspense>
        </div>
      </div>
      {adding && (
        <Suspense fallback={null}>
          <AddDiagramDialog
            room={LATEX_MAX_POSITIONS - project.positions.length}
            settings={project.settings}
            actions={actions}
            onAdded={() => updateView({ editing: true })}
            onClose={() => setAdding(false)}
          />
        </Suspense>
      )}
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}

export default LatexPage;
