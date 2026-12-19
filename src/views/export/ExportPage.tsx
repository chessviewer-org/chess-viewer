import { STARTING_FEN } from '@chessviewer-org/chess-viewer';
import { useCallback, useState } from 'react';

import { Download, LayoutGrid } from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import {
  EXPORT_BREADCRUMB_SCHEMA,
  EXPORT_HOWTO_SCHEMA
} from '@/config/seo/seoSchemas';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { isPopeye } from '@/lib/popeye/document';
import { useBoardAppearance } from '@/modules/appearance/BoardAppearanceContext';
import { DEFAULT_EXPORT_FILE_NAME } from '@/modules/export/delivery/exportJobs';
import {
  editorExportFen,
  EXPORT_BOARD_SIZE_MAX_CM,
  EXPORT_CONFIG_KEY,
  type ExportPageConfig,
  parseExportPageConfig
} from '@/modules/export/exportConfig';
import { useNotifications } from '@/ui/hooks/useNotifications';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { PageHeader } from '@/ui/PageHeader/PageHeader';
import { Seo } from '@/ui/Seo';

import { BoardStyleStep } from './components/BoardStyleStep';
import { ExportSettingsStep } from './components/ExportSettingsStep';
import { useBatchExport } from './hooks/useBatchExport';
import { type ExportTab, useExportTab } from './hooks/useExportTab';
import { useExportWizard } from './hooks/useExportWizard';
import styles from './styles/export-page.module.scss';
import {
  type BatchExportOverrides,
  type HomeStateForExport
} from './utils/exportPageTypes';

const TABS: PageTabGroup[] = [
  {
    items: [
      { id: 'board-style', label: 'Board Style', icon: LayoutGrid },
      { id: 'export-settings', label: 'Export Settings', icon: Download }
    ]
  }
];

const ExportPage = () => {
  const { pieceStyle, lightSquare, darkSquare } = useBoardAppearance();
  const [editorFen] = useLocalStorage<string>('chess-fen', STARTING_FEN);
  const savedState = parseExportPageConfig(
    sessionStorage.getItem(EXPORT_CONFIG_KEY)
  );
  const initialState = savedState ?? {
    fen: editorExportFen(editorFen),
    pieceStyle,
    showCoords: true,
    showCoordinateBorder: true,
    showThinFrame: true,
    lightSquare,
    darkSquare,
    exportQuality: 2,
    boardSize: EXPORT_BOARD_SIZE_MAX_CM,
    flipped: false,
    fileName: DEFAULT_EXPORT_FILE_NAME
  };

  return (
    <>
      <Seo
        {...getRouteSeo('/export')}
        schema={[EXPORT_HOWTO_SCHEMA, EXPORT_BREADCRUMB_SCHEMA]}
      />
      <ExportPageInner
        key={savedState ? EXPORT_CONFIG_KEY : initialState.fen}
        config={initialState}
      />
    </>
  );
};

const ExportPageInner = ({ config }: { config: ExportPageConfig }) => {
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
    setShowCoordinateBorder: (v) => updateConfig('showCoordinateBorder', v),
    setShowThinFrame: (v) => updateConfig('showThinFrame', v),
    setLightSquare: (v) => updateConfig('lightSquare', v),
    setDarkSquare: (v) => updateConfig('darkSquare', v),
    setExportQuality: (v) => updateConfig('exportQuality', v),
    setBoardSize: (v) => updateConfig('boardSize', v)
  };

  const handleFinish = useCallback(
    (asZip: boolean) => {
      const selectedFormats = [...wizard.selectedFormats];
      const names = selectedFormats.map(
        (format) => wizard.resolvedFileNames[format]
      );
      const overrides: BatchExportOverrides = {
        boardSize: wizard.activeBoardSize,
        exportQuality: wizard.resolution
      };
      updateConfig('boardSize', wizard.activeBoardSize);
      updateConfig('exportQuality', wizard.resolution);
      void exportBatch(selectedFormats, names, overrides, {
        zip: asZip,
        ...(wizard.folderEnabled && { folder: wizard.resolvedFolderName })
      });
    },
    [
      exportBatch,
      updateConfig,
      wizard.selectedFormats,
      wizard.resolvedFileNames,
      wizard.activeBoardSize,
      wizard.resolution,
      wizard.folderEnabled,
      wizard.resolvedFolderName
    ]
  );

  return (
    <div className={styles['page']}>
      <PageSidebarLayout
        contentLabel="Export Studio"
        sidebar={
          <PageTabs
            groups={TABS}
            activeId={activeTab}
            onSelect={(id) => setActiveTab(id as ExportTab)}
            ariaLabel="Export Studio sections"
          />
        }
      >
        <div className={styles.workspace}>
          <PageHeader title="Export Chess Diagram" />
          {activeTab === 'board-style' ? (
            <BoardStyleStep homeState={homeState} />
          ) : (
            <ExportSettingsStep
              wizard={wizard}
              onExport={handleFinish}
              isComposition={isPopeye(homeState.fen)}
            />
          )}
        </div>
      </PageSidebarLayout>
      <NotificationContainer
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
};

export default ExportPage;
