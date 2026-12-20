import { STARTING_FEN } from 'problemist';
import { validateFEN } from 'problemist/fairy';

import { isRecord, safeJSONParse } from '@/lib/utils/json';

export const EXPORT_CONFIG_KEY = 'cv_export_config';
export const EXPORT_BOARD_SIZE_MIN_CM = 4;
export const EXPORT_BOARD_SIZE_MAX_CM = 8;

export interface ExportPageConfig {
  fen: string;
  pieceStyle: string;
  showCoords: boolean;
  showCoordinateBorder: boolean;
  showThinFrame: boolean;
  lightSquare: string;
  darkSquare: string;
  exportQuality: number;
  boardSize: number;
  flipped: boolean;
  fileName: string;
}

const STRING_FIELDS = [
  'fen',
  'pieceStyle',
  'lightSquare',
  'darkSquare',
  'fileName'
] as const;
const BOOLEAN_FIELDS = [
  'showCoords',
  'showCoordinateBorder',
  'showThinFrame',
  'flipped'
] as const;
const NUMBER_FIELDS = ['exportQuality', 'boardSize'] as const;

export function isExportPageConfig(value: unknown): value is ExportPageConfig {
  if (!isRecord(value)) return false;
  return (
    STRING_FIELDS.every((key) => typeof value[key] === 'string') &&
    BOOLEAN_FIELDS.every((key) => typeof value[key] === 'boolean') &&
    NUMBER_FIELDS.every(
      (key) => typeof value[key] === 'number' && Number.isFinite(value[key])
    )
  );
}

export function saveExportPageConfig(config: ExportPageConfig) {
  sessionStorage.setItem(EXPORT_CONFIG_KEY, JSON.stringify(config));
}

export function parseExportPageConfig(
  raw: string | null
): ExportPageConfig | null {
  const parsed = safeJSONParse<unknown>(raw, null);
  return isExportPageConfig(parsed) ? parsed : null;
}

export function editorExportFen(stored: string): string {
  return validateFEN(stored) ? stored : STARTING_FEN;
}
