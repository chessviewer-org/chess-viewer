import { STARTING_FEN } from 'problemist';
import { validateFEN } from 'problemist/fairy';

import { tabStore } from '@/lib/platform/browserStorage';
import { isRecord, safeJSONParse } from '@/lib/utils/json';
import { type BoardMarks, isBoardMarks } from '@/modules/board/boardMarks';

export const EXPORT_CONFIG_KEY = 'cv_export_config';
export const EXPORT_FORM_KEY = 'cv_export_form';
export const EXPORT_BOARD_SIZE_MIN_CM = 4;
export const EXPORT_BOARD_SIZE_MAX_CM = 8;

export interface ExportPageConfig {
  fen: string;
  pieceStyle: string;
  showCoords: boolean;
  showThinFrame: boolean;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  marks: BoardMarks;
  showMarks: boolean;
}

const STRING_FIELDS = [
  'fen',
  'pieceStyle',
  'lightSquare',
  'darkSquare'
] as const;
const BOOLEAN_FIELDS = [
  'showCoords',
  'showThinFrame',
  'flipped',
  'showMarks'
] as const;

function isExportPageConfig(value: unknown): value is ExportPageConfig {
  if (!isRecord(value)) return false;
  return (
    STRING_FIELDS.every((key) => typeof value[key] === 'string') &&
    BOOLEAN_FIELDS.every((key) => typeof value[key] === 'boolean') &&
    isBoardMarks(value['marks'])
  );
}

export function saveExportPageConfig(config: ExportPageConfig) {
  tabStore.remove(EXPORT_FORM_KEY);
  tabStore.set(EXPORT_CONFIG_KEY, JSON.stringify(config));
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
