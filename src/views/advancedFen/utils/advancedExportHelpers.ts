import { toSafeName } from '@/lib/utils/safeFileName';
import {
  downloadJPEG,
  downloadPNG
} from '@/modules/export/render/canvasExporter';
import { downloadSVG } from '@/modules/export/render/svgExporter';
import type {
  AdvancedFENInitialProps,
  ExportConfigLike,
  ExportFormat,
  PositionSetting
} from '@/views/advancedFen/types';

import { parseSmartNaming } from './parseSmartNaming';

export const FORMAT_ORDER: ExportFormat[] = ['jpeg', 'png', 'svg'];

export function runFormat(
  format: ExportFormat,
  config: ExportConfigLike,
  name: string,
  onProg: (p: number) => void
) {
  if (format === 'png') return downloadPNG(config, name, onProg);
  if (format === 'jpeg') return downloadJPEG(config, name, onProg);
  return downloadSVG(config, name, onProg);
}

export function uniqueName(name: string, used: Set<string>): string {
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) {
    candidate = `${name}-${n}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export function resolveFileName(
  savedName: string | undefined,
  isChained: boolean,
  parsedNames: readonly string[],
  index: number
): string {
  const raw =
    !isChained && savedName
      ? (parseSmartNaming(savedName, 1).at(-1) ?? '')
      : (parsedNames[index] ?? '');
  return toSafeName(raw, `Position-${index + 1}`);
}

export function withDefaults(
  saved: PositionSetting,
  initial: AdvancedFENInitialProps
) {
  return {
    pieceStyle: saved.pieceStyle ?? initial.pieceStyle ?? 'cburnett',
    boardSize: saved.boardSize ?? initial.boardSize ?? 8,
    exportQuality: saved.exportQuality ?? initial.exportQuality ?? 2,
    showCoords: saved.showCoords ?? initial.showCoords ?? true,
    showCoordinateBorder:
      saved.showCoordinateBorder ?? initial.showCoordinateBorder ?? true,
    showThinFrame: saved.showThinFrame ?? initial.showThinFrame ?? false,
    lightSquare: saved.lightSquare ?? initial.lightSquare ?? '#f0d9b5',
    darkSquare: saved.darkSquare ?? initial.darkSquare ?? '#b58863',
    isFlipped: saved.isFlipped ?? false
  };
}

export function buildFenConfig(
  fen: string,
  saved: PositionSetting,
  initial: AdvancedFENInitialProps,
  chained: ExportConfigLike,
  isChained: boolean
): ExportConfigLike {
  if (isChained) return { ...chained, fen };
  const { isFlipped, ...settings } = withDefaults(saved, initial);
  return { ...settings, fen, flipped: isFlipped, pieceImages: {} };
}
