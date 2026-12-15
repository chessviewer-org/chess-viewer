import { useCallback } from 'react';

import { exportFailureReason } from '@/shared/utils/exportJobs';
import { validateFEN } from '@/shared/utils/fenParser';
import { logger } from '@/shared/utils/logger';
import { loadExportPieces } from '@/shared/utils/pieceLoader';
import { requestedPieceMap } from '@/shared/utils/pieceRequest';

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
        import('@/shared/utils/canvasExporter'),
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
