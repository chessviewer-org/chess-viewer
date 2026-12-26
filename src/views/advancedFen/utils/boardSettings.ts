import { t } from '@/lib/language/translate';
import type {
  AdvancedFENInitialProps,
  BoardSizePreset,
  ExportFormat,
  PositionSetting,
  PositionSettings
} from '@/views/advancedFen/types';

import { withDefaults } from './advancedExportHelpers';

const MIN_BOARD_SIZE = 4;
const MAX_BOARD_SIZE = 8;
const PRESET_SIZES: ReadonlySet<number> = new Set([4, 6, 8]);

export const toPreset = (size: number): BoardSizePreset =>
  PRESET_SIZES.has(size) ? (size as BoardSizePreset) : 'custom';

export const clampBoardSize = (size: number): number =>
  Math.min(Math.max(size, MIN_BOARD_SIZE), MAX_BOARD_SIZE);

export function applyToAll(
  settings: PositionSettings,
  fens: readonly string[],
  snapshot: PositionSetting
): PositionSettings {
  const next = { ...settings };
  for (const fen of fens) next[fen] = { ...next[fen], ...snapshot };
  return next;
}

export function validateBoardSize(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return t('Board size must be a valid number.');
  if (n < MIN_BOARD_SIZE || n > MAX_BOARD_SIZE)
    return t('Board size must be between {min} cm and {max} cm.', {
      min: MIN_BOARD_SIZE,
      max: MAX_BOARD_SIZE
    });
  return null;
}

export interface Settings {
  pieceStyle: string;
  boardSize: number;
  boardSizePreset: BoardSizePreset;
  customBoardSizeInput: string;
  exportQuality: number;
  showCoords: boolean;
  showCoordinateBorder: boolean;
  showThinFrame: boolean;
  isFlipped: boolean;
  showCoordinates: boolean;
  selectedFormats: ExportFormat[];
  fileNamesInput: string;
}

export const DEFAULT_FORMATS: ExportFormat[] = ['jpeg', 'png'];

export function settingsFrom(
  saved: PositionSetting,
  initial: AdvancedFENInitialProps,
  fallbackFormats: ExportFormat[]
): Settings {
  const resolved = withDefaults(saved, initial);
  return {
    pieceStyle: resolved.pieceStyle,
    boardSize: resolved.boardSize,
    exportQuality: resolved.exportQuality,
    showCoords: resolved.showCoords,
    showCoordinateBorder: resolved.showCoordinateBorder,
    showThinFrame: resolved.showThinFrame,
    isFlipped: resolved.isFlipped,
    boardSizePreset: toPreset(resolved.boardSize),
    customBoardSizeInput: String(resolved.boardSize),
    showCoordinates: saved.showCoordinates ?? true,
    selectedFormats: saved.selectedFormats?.length
      ? saved.selectedFormats
      : fallbackFormats,
    fileNamesInput: saved.fileName ?? initial.fileName ?? ''
  };
}
