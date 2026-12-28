import { useMemo } from 'react';

import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { useSearchParams } from '@/lib/hooks/useSearchParams';
import { t } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { withViewTransition } from '@/lib/platform/viewTransition';
import { useNotifications } from '@/ui/hooks/useNotifications';
import type { AdvancedFENInitialProps } from '@/views/advancedFen/types';
import {
  FORMAT_ORDER,
  resolveFileName
} from '@/views/advancedFen/utils/advancedExportHelpers';
import { parseSmartNaming } from '@/views/advancedFen/utils/parseSmartNaming';
import { readImportedPositions } from '@/views/advancedFen/utils/positionModel';

import { useBoardSettings } from './useBoardSettings';
import { useFavoritePositions } from './useFavoritePositions';
import { useFenCarousel } from './useFenCarousel';
import { useFenExport } from './useFenExport';
import { useFenList } from './useFenList';

const { TABS } = ADVANCED_FEN_CONFIG;

const goBack = () => window.history.back();

const MAX_IMPORT_BYTES = 1024 * 1024;

export function useAdvancedFEN(props: AdvancedFENInitialProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const notifier = useNotifications();
  const list = useFenList();
  const stars = useFavoritePositions();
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

  const requestedTab = searchParams.get('tab') ?? '';
  const activeTab = Object.values(TABS).includes(requestedTab)
    ? requestedTab
    : TABS.POSITIONS;
  function setActiveTab(tab: string) {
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

  const { pieceImages, imagesLoading } = settings;
  const isBoardReady = !imagesLoading && Object.keys(pieceImages).length > 0;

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
    const removed = validFens.indexOf(batchList[i] ?? '');
    const isLast = safeCurrentIndex === validFens.length - 1;
    if (removed !== -1 && (removed < safeCurrentIndex || isLast))
      setCurrentIndex(Math.max(0, safeCurrentIndex - 1));
    list.removeFen(i);
  }

  async function importPositions(file: File) {
    if (file.size > MAX_IMPORT_BYTES) {
      notifier.error(t('Choose a Popeye, Olive or FEN file up to 1 MB.'));
      return;
    }
    let positions: string[];
    try {
      positions = await readImportedPositions(file.name, await file.text());
    } catch (error) {
      logger.error('Could not read the position file:', error);
      notifier.error(t('Could not read {name}.', { name: file.name }));
      return;
    }
    const { added, skipped } = list.addImported(positions);
    if (added === 0) {
      notifier.error(
        t('{name} has no new valid positions.', { name: file.name })
      );
      return;
    }
    if (skipped > 0)
      notifier.warning(
        t('Added {count} from {name}; skipped {skipped}.', {
          count: added,
          name: file.name,
          skipped
        })
      );
  }

  return {
    state: {
      ...settings.state,
      fens,
      favorites: stars.favorites,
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
      pieceImages,
      isBoardReady,
      exportConfig: settings.exportConfig,
      parsedNames,
      activeFileName,
      notifications: notifier.notifications
    },
    handlers: {
      ...settings.actions,
      removeNotification: notifier.removeNotification,
      removeFenInput,
      updateFen: list.updateFen,
      handlePasteFEN: list.pasteFen,
      handleImportFile: (file: File) => void importPositions(file),
      handleClearPositions: () => {
        setCurrentIndex(0);
        list.clearBatch();
      },
      toggleFavorite: stars.toggleFavorite,
      handlePrevious: carousel.previous,
      handleNext: carousel.next,
      handleShowPositionsTab: () => setActiveTab(TABS.POSITIONS),
      handleTogglePlay: carousel.togglePlay,
      handleSetIntervalTime: carousel.selectInterval,
      handleToggleIntervalMenu: carousel.toggleIntervalMenu,
      handlePauseExport: exporter.pause,
      handleResumeExport: exporter.resume,
      handleCancelExportProgress: exporter.cancel,
      setActiveTab,
      handleExportActive: exporter.exportActive,
      handleExportBatch: exporter.exportBatch
    }
  };
}
