import { requestedPieceMap } from '@/lib/pieces/pieceRequest';
import { loadExportPieces } from '@/lib/pieces/pieceUtils';
import type { ZipEntry } from '@/lib/platform/zipFiles';
import { runExportJobs } from '@/modules/export/delivery/exportJobs';
import {
  checkCancellation,
  waitWhilePaused
} from '@/modules/export/delivery/exportState';
import { getRasterBlob } from '@/modules/export/render/canvasExporter';
import { getSVGBlob } from '@/modules/export/render/svgExporter';
import type {
  AdvancedFENInitialProps,
  ExportConfigLike,
  ExportFormat,
  ExportState,
  PositionSettings
} from '@/views/advancedFen/types';

import {
  buildFenConfig,
  FORMAT_ORDER,
  resolveFileName,
  uniqueName
} from './advancedExportHelpers';

export interface Failure {
  label: string;
  reason: string;
}

export interface BatchInput {
  fens: string[];
  validFens: string[];
  positionSettings: PositionSettings;
  initial: AdvancedFENInitialProps;
  isChained: boolean;
  formats: ExportFormat[];
  exportConfig: ExportConfigLike;
  parsedNames: string[];
  onProgress: (state: ExportState) => void;
}

export async function collectBatchEntries({
  fens,
  validFens,
  positionSettings,
  initial,
  isChained,
  formats,
  exportConfig,
  parsedNames,
  onProgress
}: BatchInput) {
  const formatsFor = (fen: string) =>
    isChained
      ? formats
      : FORMAT_ORDER.filter((f) =>
          (positionSettings[fen]?.selectedFormats ?? formats).includes(f)
        );
  const total = validFens.reduce((n, fen) => n + formatsFor(fen).length, 0);
  const requested = requestedPieceMap({ positions: fens });
  const entries: ZipEntry[] = [];
  const saved: string[] = [];
  const failed: Failure[] = [];
  const usedNames = new Set<string>();
  let done = 0;

  for (let i = 0; i < validFens.length; i++) {
    const fen = validFens[i]!;
    const settings = positionSettings[fen] ?? {};
    const config = buildFenConfig(
      fen,
      settings,
      initial,
      exportConfig,
      isChained
    );
    config.pieceImages = await loadExportPieces(config.pieceStyle, requested);
    const base = uniqueName(
      resolveFileName(settings.fileName, isChained, parsedNames, i),
      usedNames
    );

    const outcome = await runExportJobs(
      formatsFor(fen).map((format) => {
        const ext = format === 'jpeg' ? 'jpg' : format;
        return {
          label: `${base}.${ext}`,
          run: async () => {
            await waitWhilePaused();
            checkCancellation();
            const report = (p: number) =>
              onProgress({
                isExporting: true,
                currentFormat: format,
                progress: ((done + p / 100) / total) * 100,
                status: `${i + 1}/${validFens.length}`
              });
            const blob =
              format === 'svg'
                ? await getSVGBlob(config, report)
                : await getRasterBlob(config, format, report);
            entries.push({ path: `${base}/${base}.${ext}`, blob });
            done++;
          }
        };
      })
    );
    saved.push(...outcome.done);
    failed.push(...outcome.failed);
  }

  return { entries, saved, failed };
}
