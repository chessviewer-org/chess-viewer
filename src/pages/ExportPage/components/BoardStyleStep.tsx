import { sanitizeHexColor } from '@chessviewer-org/chess-viewer';
import { useCallback } from 'react';

import { BoardStylePanel } from '@/components/features/BoardStyle/BoardStylePanel';
import { DisplayOptions } from '@/components/features/BoardStyle/DisplayOptions';
import { CompositionLegend } from '@/components/interactions/FairySetup/CompositionLegend';
import { StudioSplit } from '@/components/layout/StudioSplit/StudioSplit';
import type { HomeStateForExport } from '@/pages/ExportPage/utils/exportPageTypes';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from '@/shared/constants';
import { usePieceImages } from '@/shared/hooks/usePieceImages';

import { BoardPreviewCanvas } from './BoardPreviewCanvas';

interface BoardStyleStepProps {
  homeState: HomeStateForExport;
}

export function BoardStyleStep({ homeState }: BoardStyleStepProps) {
  const { lightSquare, darkSquare } = homeState;

  const { pieceImages, isLoading } = usePieceImages(homeState.pieceStyle, {
    positions: homeState.fen
  });

  const applyPreset = useCallback(
    (light: string, dark: string) => {
      homeState.setLightSquare(sanitizeHexColor(light, DEFAULT_LIGHT_SQUARE));
      homeState.setDarkSquare(sanitizeHexColor(dark, DEFAULT_DARK_SQUARE));
    },
    [homeState]
  );

  const handlePieceSelect = useCallback(
    (id: string) => {
      homeState.setPieceStyle(id);
    },
    [homeState]
  );

  return (
    <StudioSplit
      pageScroll
      board={
        <>
          <div>
            <BoardPreviewCanvas
              fen={homeState.fen}
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              pieceImages={pieceImages}
              piecesLoading={isLoading}
              showCoords={homeState.showCoords}
              showThinFrame={homeState.showThinFrame}
              flipped={homeState.flipped}
            />
            <CompositionLegend fen={homeState.fen} pieceImages={pieceImages} />
          </div>
          <DisplayOptions
            showCoords={homeState.showCoords}
            setShowCoords={homeState.setShowCoords}
            showThinFrame={homeState.showThinFrame}
            setShowThinFrame={homeState.setShowThinFrame}
            hideLabel={true}
          />
        </>
      }
      panel={
        <BoardStylePanel
          lightSquare={lightSquare}
          darkSquare={darkSquare}
          pieceStyle={homeState.pieceStyle}
          onApplyTheme={applyPreset}
          onSelectPiece={handlePieceSelect}
        />
      }
    />
  );
}
