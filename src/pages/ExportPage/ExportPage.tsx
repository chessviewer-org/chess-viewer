import { STARTING_FEN } from '@chessviewer-org/chess-viewer';
import { useCallback, useState } from 'react';
import { Link } from 'wouter';

import { Download, LayoutGrid } from '@/assets/icons';
import { PageSidebarLayout } from '@/components/layout/Sidebar/PageSidebarLayout';
import {
  type PageTabGroup,
  PageTabs
} from '@/components/layout/Sidebar/PageTabs';
import {
  EXPORT_BREADCRUMB_SCHEMA,
  EXPORT_HOWTO_SCHEMA,
  getRouteSeo
} from '@/shared/constants';
import { useBoardAppearance } from '@/shared/contexts/BoardAppearanceContext';
import { useNotifications } from '@/shared/hooks/useNotifications';
import { NotificationContainer } from '@/shared/ui/NotificationContainer';
import { PageHeader } from '@/shared/ui/PageHeader/PageHeader';
import { Seo } from '@/shared/ui/Seo';
import { DEFAULT_EXPORT_FILE_NAME } from '@/shared/utils/exportJobs';
import { isPopeye } from '@/shared/utils/popeye';

import { BoardStyleStep } from './components/BoardStyleStep';
import { ExportSettingsStep } from './components/ExportSettingsStep';
import { useBatchExport } from './hooks/useBatchExport';
import { type ExportTab, useExportTab } from './hooks/useExportTab';
import { useExportWizard } from './hooks/useExportWizard';
import styles from './styles/export-page.module.scss';
import {
  EXPORT_BOARD_SIZE_MAX_CM,
  EXPORT_CONFIG_KEY,
  type ExportPageConfig,
  parseExportPageConfig
} from './utils/exportConfig';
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
  const initialState = parseExportPageConfig(
    sessionStorage.getItem(EXPORT_CONFIG_KEY)
  ) ?? {
    fen: STARTING_FEN,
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
      <ExportPageInner config={initialState} />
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
          <PageHeader
            title="Export Chess Diagram"
            description={
              <>
                Download a print-ready PNG, JPEG or SVG. To change the position,
                open the{' '}
                <Link href="/" className={styles.editorLink}>
                  chess diagram editor
                </Link>
                .
              </>
            }
          />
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
