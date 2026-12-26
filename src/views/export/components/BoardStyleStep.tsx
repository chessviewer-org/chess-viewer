import { sanitizeHexColor } from 'problemist';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from 'problemist';
import { useCallback } from 'react';

import { BoardStylePanel } from '@/modules/appearance/BoardStyle/BoardStylePanel';
import { DisplayOptions } from '@/modules/appearance/BoardStyle/DisplayOptions';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { hasMarks } from '@/modules/board/boardMarks';
import { BoardPreviewCanvas } from '@/modules/export/BoardPreviewCanvas';
import { CompositionLegend } from '@/modules/fairy/CompositionLegend';
import { StudioSplit } from '@/ui/layout/StudioSplit/StudioSplit';
import styles from '@/views/export/styles/board-style-step.module.scss';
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
          <div className={styles.framed}>
            <BoardPreviewCanvas
              fen={homeState.fen}
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              pieceImages={pieceImages}
              piecesLoading={isLoading}
              showCoords={homeState.showCoords}
              showThinFrame={homeState.showThinFrame}
              flipped={homeState.flipped}
              marks={homeState.showMarks ? homeState.marks : undefined}
            />
            <CompositionLegend fen={homeState.fen} pieceImages={pieceImages} />
          </div>
          <div className={styles.options}>
            <DisplayOptions
              showCoords={homeState.showCoords}
              setShowCoords={homeState.setShowCoords}
              showThinFrame={homeState.showThinFrame}
              setShowThinFrame={homeState.setShowThinFrame}
              hideLabel={true}
              {...(hasMarks(homeState.marks) && {
                showMarks: homeState.showMarks,
                setShowMarks: homeState.setShowMarks
              })}
            />
          </div>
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
