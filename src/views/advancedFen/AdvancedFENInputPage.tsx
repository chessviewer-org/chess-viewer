import type React from 'react';
import { memo } from 'react';

import { Eye, Globe, List, Sliders } from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import {
  ADVANCED_FEN_BREADCRUMB_SCHEMA,
  SOFTWARE_APP_SCHEMA
} from '@/config/seo/seoSchemas';
import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { t } from '@/lib/language/translate';
import { ExportProgress } from '@/modules/export/ExportProgress';
import pageStyles from '@/styles/layout/styles/page.module.scss';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { StudioSplit } from '@/ui/layout/StudioSplit/StudioSplit';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { Seo } from '@/ui/Seo';

import { InteractiveBoardColumn } from './components/InteractiveBoardColumn';
import { NoValidPositions } from './components/NoValidPositions';
import { PositionsTab } from './components/PositionsTab';
import { WizardExportSettings } from './components/WizardExportSettings';
import { WizardVisualSetup } from './components/WizardVisualSetup';
import { useAdvancedFEN } from './hooks/useAdvancedFEN';
import styles from './styles/advanced-fen-layout.module.scss';
import type { AdvancedFENInitialProps } from './types';

const { TABS } = ADVANCED_FEN_CONFIG;

const AdvancedFENInputPage = memo(function AdvancedFENInputPage(
  props: AdvancedFENInitialProps
): React.JSX.Element {
  const { state, handlers } = useAdvancedFEN(props);

  const groups: PageTabGroup[] = [
    {
      items: [{ id: TABS.POSITIONS, icon: List, label: t('Positions') }]
    },
    {
      id: 'preview-export-group',
      label: t('Preview / Export'),
      icon: Eye,
      isCollapsible: true,
      items: [
        { id: TABS.PREVIEW, icon: Sliders, label: t('Board Style & Preview') },
        { id: TABS.EXPORT, icon: Globe, label: t('Export Settings') }
      ]
    }
  ];

  const interactiveBoard = (
    <InteractiveBoardColumn state={state} handlers={handlers} />
  );

  return (
    <div className={pageStyles.page}>
      <Seo
        {...getRouteSeo('/advanced-fen')}
        schema={[SOFTWARE_APP_SCHEMA, ADVANCED_FEN_BREADCRUMB_SCHEMA]}
      />
      {state.activeTab !== TABS.POSITIONS && (
        <h1 className={pageStyles.title}>
          {t('Batch FEN Export — Chess Diagram Studio')}
        </h1>
      )}

      <PageSidebarLayout
        contentLabel={t('Editor content')}
        sidebar={
          <PageTabs
            groups={groups}
            activeId={state.activeTab}
            onSelect={handlers.setActiveTab}
            ariaLabel={t('Advanced FEN sections')}
          />
        }
      >
        <div className={styles.workspace}>
          {state.activeTab === TABS.POSITIONS && (
            <PositionsTab
              fens={state.fens}
              fenErrors={state.fenErrors}
              duplicateWarning={state.duplicateWarning}
              favorites={state.favorites}
              pastedIndex={state.pastedIndex}
              onUpdateFen={handlers.updateFen}
              onRemoveFen={handlers.removeFenInput}
              onToggleFavorite={handlers.toggleFavorite}
              onPasteFEN={handlers.handlePasteFEN}
              onImportFile={handlers.handleImportFile}
              onClear={handlers.handleClearPositions}
            />
          )}

          {state.activeTab === TABS.PREVIEW && (
            <div className={styles.tabPanel}>
              {!state.hasValidFens ? (
                <NoValidPositions
                  onGoToPositions={handlers.handleShowPositionsTab}
                />
              ) : (
                <StudioSplit
                  board={interactiveBoard}
                  panel={
                    <WizardVisualSetup state={state} handlers={handlers} />
                  }
                />
              )}
            </div>
          )}

          {state.activeTab === TABS.EXPORT && (
            <div className={styles.tabPanel}>
              {!state.hasValidFens ? (
                <NoValidPositions
                  onGoToPositions={handlers.handleShowPositionsTab}
                />
              ) : (
                <StudioSplit
                  board={interactiveBoard}
                  panel={
                    <WizardExportSettings state={state} handlers={handlers} />
                  }
                />
              )}
            </div>
          )}
        </div>
      </PageSidebarLayout>

      {state.exportState.isExporting && (
        <ExportProgress
          isExporting={state.exportState.isExporting}
          progress={state.exportState.progress}
          currentFormat={state.exportState.currentFormat}
          statusText={state.exportState.status}
          config={{ ...state.exportConfig, fen: state.exportConfig.fen || '' }}
          isPaused={state.isPaused}
          onPause={handlers.handlePauseExport}
          onResume={handlers.handleResumeExport}
          onCancel={handlers.handleCancelExportProgress}
        />
      )}
      <NotificationContainer
        notifications={state.notifications}
        onRemove={handlers.removeNotification}
      />
    </div>
  );
});

AdvancedFENInputPage.displayName = 'AdvancedFENInputPage';
export default AdvancedFENInputPage;
