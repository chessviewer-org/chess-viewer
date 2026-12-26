import { validateFEN } from 'problemist/fairy';
import { useCallback } from 'react';

import { t, tKnown } from '@/lib/language/translate';
import { loadExportPieces } from '@/lib/pieces/pieceLoader';
import { requestedPieceMap } from '@/lib/pieces/pieceRequest';
import { logger } from '@/lib/platform/logger';
import { exportFailureReason } from '@/modules/export/delivery/exportJobs';

import type { useHomeBoardState } from './useHomeBoardState';

export function useCopyBoardImage(
  {
    fen,
    pieceStyle,
    boardSize,
    exportQuality,
    lightSquare,
    darkSquare,
    flipped
  }: ReturnType<typeof useHomeBoardState>,
  showError: (message: string) => void
) {
  return useCallback(async (): Promise<boolean> => {
    if (!validateFEN(fen)) {
      showError(t('Copy failed: the FEN is not a valid position'));
      return false;
    }
    try {
      const [{ copyToClipboard }, pieceImages] = await Promise.all([
        import('@/modules/export/render/canvasExporter'),
        loadExportPieces(pieceStyle, requestedPieceMap({ positions: fen }))
      ]);
      await copyToClipboard({
        fen,
        pieceImages,
        boardSize,
        exportQuality,
        lightSquare,
        darkSquare,
        flipped,
        showCoords: true,
        showThinFrame: true
      });
      return true;
    } catch (error) {
      logger.error('Copy failed:', error);
      showError(
        t('Copy failed: {reason}', {
          reason: tKnown(exportFailureReason(error))
        })
      );
      return false;
    }
  }, [
    fen,
    pieceStyle,
    boardSize,
    exportQuality,
    lightSquare,
    darkSquare,
    flipped,
    showError
  ]);
}
