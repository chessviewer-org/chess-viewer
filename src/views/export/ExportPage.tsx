import { STARTING_FEN } from 'problemist';
import { isPopeye } from 'problemist/popeye';
import { useCallback, useState } from 'react';

import { Download } from '@/assets/icons';
import { LayoutGrid } from '@/assets/icons/pageIcons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { EXPORT_BREADCRUMB_SCHEMA } from '@/config/seo/seoSchemas';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { t, tKnown } from '@/lib/language/translate';
import { tabStore } from '@/lib/platform/browserStorage';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { NO_MARKS } from '@/modules/board/boardMarks';
import {
  editorExportFen,
  EXPORT_CONFIG_KEY,
  type ExportPageConfig,
  parseExportPageConfig
} from '@/modules/export/exportConfig';
import { useNotifications } from '@/ui/hooks/useNotifications';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { Seo } from '@/ui/Seo';

import { BoardStyleStep } from './components/BoardStyleStep';
import { ExportSettingsStep } from './components/ExportSettingsStep';
import { useBatchExport } from './hooks/useBatchExport';
import { type ExportTab, useExportTab } from './hooks/useExportTab';
import { useExportWizard } from './hooks/useExportWizard';
import styles from './styles/export-page.module.scss';
import type { HomeStateForExport } from './utils/exportPageTypes';

const TABS: PageTabGroup[] = [
  {
    items: [
      { id: 'board-style', label: 'Board Style', icon: LayoutGrid },
      { id: 'export-settings', label: 'Export Settings', icon: Download }
    ]
  }
];

function ExportPage() {
  const { pieceStyle, lightSquare, darkSquare } = useBoardAppearance();
  const [editorFen] = useLocalStorage<string>('chess-fen', STARTING_FEN);
  const savedState = parseExportPageConfig(tabStore.get(EXPORT_CONFIG_KEY));
  const initialState = savedState ?? {
    fen: editorExportFen(editorFen),
    pieceStyle,
    showCoords: true,
    showThinFrame: true,
    lightSquare,
    darkSquare,
    flipped: false,
    marks: NO_MARKS,
    showMarks: true
  };

  return (
    <>
      <Seo {...getRouteSeo('/export')} schema={EXPORT_BREADCRUMB_SCHEMA} />
      <ExportPageInner
        key={savedState ? EXPORT_CONFIG_KEY : initialState.fen}
        config={initialState}
      />
    </>
  );
}

interface ExportPageInnerProps {
  config: ExportPageConfig;
}

function ExportPageInner({ config }: ExportPageInnerProps) {
  const wizard = useExportWizard();
  const [activeTab, setActiveTab] = useExportTab();

  const { notifications, error, info, warning, removeNotification } =
    useNotifications();

  const [boardConfig, setBoardConfig] = useState(config);
  const updateConfig = useCallback(
    <K extends keyof ExportPageConfig>(key: K, value: ExportPageConfig[K]) =>
      setBoardConfig((prev) => ({ ...prev, [key]: value })),
    []
  );

  const exportBatch = useBatchExport({
    ...boardConfig,
    notify: { error, info, warning }
  });

  const homeState: HomeStateForExport = {
    ...boardConfig,
    setPieceStyle: (v) => updateConfig('pieceStyle', v),
    setShowCoords: (v) => updateConfig('showCoords', v),
    setShowThinFrame: (v) => updateConfig('showThinFrame', v),
    setShowMarks: (v) => updateConfig('showMarks', v),
    setLightSquare: (v) => updateConfig('lightSquare', v),
    setDarkSquare: (v) => updateConfig('darkSquare', v)
  };

  const handleFinish = useCallback(
    (asZip: boolean) => {
      const selectedFormats = [...wizard.selectedFormats];
      const names = selectedFormats.map(
        (format) => wizard.resolvedFileNames[format]
      );
      const size = {
        boardSize: wizard.activeBoardSize,
        exportQuality: wizard.resolution
      };
      void exportBatch(selectedFormats, names, size, {
        zip: asZip,
        ...(wizard.folderEnabled && { folder: wizard.resolvedFolderName })
      });
    },
    [
      exportBatch,
      wizard.selectedFormats,
      wizard.resolvedFileNames,
      wizard.activeBoardSize,
      wizard.resolution,
      wizard.folderEnabled,
      wizard.resolvedFolderName
    ]
  );

  return (
    <div className={styles.page}>
      <h1 className="sr-only">{t('Export Chess Diagram')}</h1>
      <PageSidebarLayout
        contentLabel={t('Export Studio')}
        sidebar={
          <PageTabs
            groups={TABS.map(({ items }) => ({
              items: items.map((item) => ({
                ...item,
                label: tKnown(item.label)
              }))
            }))}
            activeId={activeTab}
            onSelect={(id) => setActiveTab(id as ExportTab)}
            ariaLabel={t('Export Studio sections')}
          />
        }
      >
        {activeTab === 'board-style' ? (
          <BoardStyleStep homeState={homeState} />
        ) : (
          <ExportSettingsStep
            wizard={wizard}
            onExport={handleFinish}
            isComposition={isPopeye(homeState.fen)}
          />
        )}
      </PageSidebarLayout>
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
}

export default ExportPage;
