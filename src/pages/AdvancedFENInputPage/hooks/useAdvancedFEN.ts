import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';

import type { AdvancedFENInitialProps } from '@/pages/AdvancedFENInputPage/types';
import {
  FORMAT_ORDER,
  resolveFileName
} from '@/pages/AdvancedFENInputPage/utils/advancedExportHelpers';
import { parseSmartNaming } from '@/pages/AdvancedFENInputPage/utils/parseSmartNaming';
import { ADVANCED_FEN_CONFIG } from '@/shared/constants';
import { useChessBoard } from '@/shared/hooks/useChessBoard';
import { useNotifications } from '@/shared/hooks/useNotifications';
import { useSearchParams } from '@/shared/hooks/useSearchParams';
import { withViewTransition } from '@/shared/utils/viewTransition';

import { useBoardSettings } from './useBoardSettings';
import { useFenCarousel } from './useFenCarousel';
import { useFenExport } from './useFenExport';
import { useFenList } from './useFenList';

const { DEFAULT_FENS, TABS } = ADVANCED_FEN_CONFIG;

const goBack = () => window.history.back();

const MAX_IMPORT_BYTES = 1024 * 1024;

export function useAdvancedFEN(props: AdvancedFENInitialProps = {}) {
  const [, navigate] = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const notifier = useNotifications();
  const list = useFenList();
  const { fens, validFens, batchList } = list;

  const carousel = useFenCarousel(validFens.length, goBack);
  const { currentIndex, setCurrentIndex } = carousel;
  const safeCurrentIndex = Math.min(
    currentIndex,
    Math.max(0, validFens.length - 1)
  );
  const currentFen = validFens[safeCurrentIndex] ?? '';

  const settings = useBoardSettings(props, currentFen, validFens, fens);
  const { positionSettings, isChained, fileNamesInput } = settings;

  const [wizardStep, setWizardStep] = useState<1 | 2>(1);

  const activeTab = searchParams.get('tab') || TABS.POSITIONS;
  function setActiveTab(val: React.SetStateAction<string>) {
    const tab = typeof val === 'function' ? val(activeTab) : val;
    withViewTransition(() =>
      setSearchParams(
        (p) => {
          p.set('tab', tab);
          return p;
        },
        { replace: true }
      )
    );
  }

  const { board: boardState } = useChessBoard(
    currentFen || DEFAULT_FENS[0] || ''
  );
  const { pieceImages, imagesLoading } = settings;
  const isBoardReady =
    Array.isArray(boardState) &&
    boardState.length === 8 &&
    !imagesLoading &&
    !!pieceImages &&
    Object.keys(pieceImages).length > 0;

  const parsedNames = useMemo(
    () => parseSmartNaming(fileNamesInput, validFens.length),
    [fileNamesInput, validFens.length]
  );
  const activeFileName = useMemo(
    () =>
      resolveFileName(
        positionSettings[currentFen]?.fileName,
        isChained,
        parsedNames,
        safeCurrentIndex
      ),
    [isChained, positionSettings, currentFen, parsedNames, safeCurrentIndex]
  );

  const exporter = useFenExport({
    notifier,
    fens,
    validFens,
    positionSettings,
    initial: settings.initial,
    isChained,
    formats: FORMAT_ORDER.filter((f) => settings.selectedFormats.includes(f)),
    exportConfig: settings.exportConfig,
    parsedNames,
    activeFileName
  });

  function removeFenInput(i: number) {
    if (i >= batchList.length) return;
    if (currentIndex >= batchList.length - 1)
      setCurrentIndex(Math.max(0, batchList.length - 2));
    list.removeFen(i);
  }

  async function importPositions(file: File) {
    if (file.size > MAX_IMPORT_BYTES) {
      notifier.error('Choose a Popeye or FEN file up to 1 MB.');
      return;
    }
    const { added, skipped } = list.addImported(await file.text());
    if (added === 0) {
      notifier.error(`${file.name} has no new valid positions.`);
      return;
    }
    if (skipped > 0)
      notifier.warning(`Added ${added} from ${file.name}; skipped ${skipped}.`);
  }

  return {
    state: {
      ...settings.state,
      fens,
      favorites: list.favorites,
      currentIndex,
      isPlaying: carousel.isPlaying,
      intervalTime: carousel.intervalTime,
      showIntervalMenu: carousel.showIntervalMenu,
      pastedIndex: list.pastedIndex,
      fenErrors: list.fenErrors,
      duplicateWarning: list.duplicateWarning,
      activeTab,
      exportState: exporter.exportState,
      isPaused: exporter.isPaused,
      validFens,
      hasValidFens: validFens.length > 0,
      safeCurrentIndex,
      currentFen,
      boardState,
      pieceImages,
      isBoardReady,
      exportConfig: settings.exportConfig,
      wizardStep,
      resolvedActiveFileNames: {
        jpeg: activeFileName,
        png: activeFileName,
        svg: activeFileName
      },
      parsedNames,
      activeFileName,
      notifications: notifier.notifications
    },
    handlers: {
      ...settings.actions,
      removeNotification: notifier.removeNotification,
      handleBack: goBack,
      removeFenInput,
      updateFen: list.updateFen,
      handlePasteFEN: list.pasteFen,
      handleImportFile: (file: File) => void importPositions(file),
      handleClearPositions: () => {
        setCurrentIndex(0);
        list.clearBatch();
      },
      toggleFavorite: list.toggleFavorite,
      handlePrevious: carousel.previous,
      handleNext: carousel.next,
      handleShowPositionsTab: () => setActiveTab(TABS.POSITIONS),
      handleTogglePlay: carousel.togglePlay,
      handleSetIntervalTime: carousel.selectInterval,
      handleToggleIntervalMenu: carousel.toggleIntervalMenu,
      handleSetFen: (fen: string) => {
        const i = batchList.indexOf(currentFen);
        if (i !== -1) list.updateFen(i, fen);
      },
      handleSettingsClick: () =>
        navigate('/settings', {
          state: { returnTo: '/advanced-fen', returnTab: activeTab }
        }),
      handlePauseExport: exporter.pause,
      handleResumeExport: exporter.resume,
      handleCancelExportProgress: exporter.cancel,
      setActiveTab,
      setWizardStep,
      handleExportActive: exporter.exportActive,
      handleExportBatch: exporter.exportBatch
    }
  };
}
