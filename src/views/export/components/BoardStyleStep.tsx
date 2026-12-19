import { sanitizeHexColor } from '@chessviewer-org/chess-viewer';
import {
  DEFAULT_DARK_SQUARE,
  DEFAULT_LIGHT_SQUARE
} from '@chessviewer-org/chess-viewer';
import { useCallback } from 'react';

import { BoardStylePanel } from '@/modules/appearance/BoardStyle/BoardStylePanel';
import { DisplayOptions } from '@/modules/appearance/BoardStyle/DisplayOptions';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { BoardPreviewCanvas } from '@/modules/export/BoardPreviewCanvas';
import { CompositionLegend } from '@/modules/fairy/CompositionLegend';
import { StudioSplit } from '@/ui/layout/StudioSplit/StudioSplit';
import type { HomeStateForExport } from '@/views/export/utils/exportPageTypes';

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
