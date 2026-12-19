import { useCallback } from 'react';

import { validateFEN } from '@/lib/chess/fenParser';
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
      showError('Copy failed: the FEN is not a valid position');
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
        showCoordinateBorder: true,
        showThinFrame: true
      });
      return true;
    } catch (error) {
      logger.error('Copy failed:', error);
      showError(`Copy failed: ${exportFailureReason(error)}`);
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
