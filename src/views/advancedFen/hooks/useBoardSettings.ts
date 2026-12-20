import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { useTheme } from '@/modules/appearance/hooks/useTheme';
import type {
  AdvancedFENInitialProps,
  BoardSizePreset,
  ExportConfigLike,
  ExportFormat,
  PositionSetting,
  PositionSettings
} from '@/views/advancedFen/types';
import { withDefaults } from '@/views/advancedFen/utils/advancedExportHelpers';
import {
  applyToAll,
  clampBoardSize,
  DEFAULT_FORMATS,
  type Settings,
  settingsFrom,
  validateBoardSize
} from '@/views/advancedFen/utils/boardSettings';

export function useBoardSettings(
  props: AdvancedFENInitialProps,
  currentFen: string,
  validFens: string[],
  fens: string[]
) {
  const [init] = useState(props);
  const [settings, setSettings] = useState<Settings>(() => ({
    ...settingsFrom({}, props, DEFAULT_FORMATS),
    fileNamesInput:
      props.fileName === 'chess-board' ? '' : (props.fileName ?? '')
  }));
  const [isChained, setIsChained] = useState(false);
  const [positionSettings, setPositionSettings] =
    useLocalStorage<PositionSettings>('advanced-fen-position-settings', {});

  const defaults = withDefaults({}, props);
  const { lightSquare, darkSquare, setLightSquare, setDarkSquare } = useTheme({
    initialLight: defaults.lightSquare,
    initialDark: defaults.darkSquare
  });
  const { pieceImages, isLoading: imagesLoading } = usePieceImages(
    settings.pieceStyle,
    { positions: fens }
  );

  const snapshot = useMemo<PositionSetting>(
    () => ({
      pieceStyle: settings.pieceStyle,
      boardSize: settings.boardSize,
      fileName: settings.fileNamesInput,
      exportQuality: settings.exportQuality,
      showCoords: settings.showCoords,
      showCoordinateBorder: settings.showCoordinateBorder,
      showThinFrame: settings.showThinFrame,
      isFlipped: settings.isFlipped,
      showCoordinates: settings.showCoordinates,
      selectedFormats: settings.selectedFormats,
      lightSquare,
      darkSquare
    }),
    [settings, lightSquare, darkSquare]
  );

  const savedRef = useRef(positionSettings);
  const chainedRef = useRef(isChained);
  useLayoutEffect(() => {
    savedRef.current = positionSettings;
    chainedRef.current = isChained;
  }, [positionSettings, isChained]);
  const [loadedFen, setLoadedFen] = useState('');
  useLayoutEffect(() => {
    if (!currentFen) return;
    const saved = chainedRef.current ? null : savedRef.current[currentFen];
    if (saved !== null) {
      setSettings((prev) =>
        settingsFrom(saved ?? {}, init, prev.selectedFormats)
      );
      if (saved?.lightSquare) setLightSquare(saved.lightSquare);
      if (saved?.darkSquare) setDarkSquare(saved.darkSquare);
    }
    setLoadedFen(currentFen);
  }, [currentFen, setLightSquare, setDarkSquare, init]);

  useEffect(() => {
    if (!currentFen || loadedFen !== currentFen) return;
    setPositionSettings((prev) =>
      isChained
        ? applyToAll(prev, validFens, snapshot)
        : { ...prev, [currentFen]: snapshot }
    );
  }, [
    currentFen,
    loadedFen,
    isChained,
    validFens,
    snapshot,
    setPositionSettings
  ]);

  const exportConfig = useMemo<ExportConfigLike>(
    () => ({
      fen: currentFen,
      pieceStyle: settings.pieceStyle,
      boardSize: settings.boardSize,
      showCoords: settings.showCoords,
      showCoordinateBorder: settings.showCoordinateBorder,
      showThinFrame: settings.showThinFrame,
      lightSquare,
      darkSquare,
      flipped: settings.isFlipped,
      pieceImages: pieceImages ?? {},
      exportQuality: settings.exportQuality
    }),
    [currentFen, settings, lightSquare, darkSquare, pieceImages]
  );

  const patch = (changes: Partial<Settings>) =>
    setSettings((prev) => ({ ...prev, ...changes }));
  const unlinkedPatch = (changes: Partial<Settings>) => {
    setIsChained(false);
    patch(changes);
  };

  return {
    initial: init,
    positionSettings,
    exportConfig,
    pieceImages,
    imagesLoading,
    selectedFormats: settings.selectedFormats,
    fileNamesInput: settings.fileNamesInput,
    isChained,
    state: {
      isFlipped: settings.isFlipped,
      showCoordinates: settings.showCoordinates,
      pieceStyle: settings.pieceStyle,
      boardSize: settings.boardSize,
      exportQuality: settings.exportQuality,
      showCoordsLocal: settings.showCoords,
      showCoordinateBorder: settings.showCoordinateBorder,
      showThinFrame: settings.showThinFrame,
      theme: { lightSquare, darkSquare, setLightSquare, setDarkSquare },
      boardSizePreset: settings.boardSizePreset,
      customBoardSizeInput: settings.customBoardSizeInput,
      customBoardSizeError: validateBoardSize(settings.customBoardSizeInput),
      selectedFormats: settings.selectedFormats,
      fileNamesInput: settings.fileNamesInput,
      isChained
    },
    actions: {
      setIsChained,
      setShowCoordsLocal: (showCoords: boolean) => patch({ showCoords }),
      setShowThinFrame: (showThinFrame: boolean) => patch({ showThinFrame }),
      setExportQuality: (exportQuality: number) =>
        unlinkedPatch({ exportQuality }),
      setPieceStyle: (pieceStyle: string) => unlinkedPatch({ pieceStyle }),
      updateFileNames: (fileNamesInput: string) =>
        unlinkedPatch({ fileNamesInput }),
      toggleFormat: (format: ExportFormat) => {
        setIsChained(false);
        setSettings((prev) => {
          const current = prev.selectedFormats;
          if (!current.includes(format))
            return { ...prev, selectedFormats: [...current, format] };
          if (current.length === 1) return prev;
          return {
            ...prev,
            selectedFormats: current.filter((f) => f !== format)
          };
        });
      },
      selectBoardSizePreset: (boardSizePreset: BoardSizePreset) =>
        unlinkedPatch(
          boardSizePreset === 'custom'
            ? { boardSizePreset }
            : {
                boardSizePreset,
                boardSize: boardSizePreset,
                customBoardSizeInput: String(boardSizePreset)
              }
        ),
      updateCustomBoardSize: (value: string) => {
        const text = value.trim();
        if (text && !/^\d*\.?\d*$/.test(text)) return;
        const n = Number(text);
        unlinkedPatch({
          boardSizePreset: 'custom',
          customBoardSizeInput: value,
          ...(Number.isFinite(n) && { boardSize: clampBoardSize(n) })
        });
      },
      handleApplyPresetTheme: (light: string, dark: string) => {
        setIsChained(false);
        setLightSquare(light);
        setDarkSquare(dark);
      },
      handleApplyToAll: () => {
        setIsChained(true);
        setPositionSettings((p) => applyToAll(p, validFens, snapshot));
      }
    }
  };
}
