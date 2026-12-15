import React, { useCallback } from 'react';
import { useLocation } from 'wouter';

import { FenToolbar } from '@/components/features/Fen/components/FenToolbar';
import { ChessEditor } from '@/components/interactions/Editor/components/ChessEditor';
import type { FairySymbolPaletteProps } from '@/components/interactions/PiecePalette/FairySymbolPalette';
import { saveExportPageConfig } from '@/pages/ExportPage/utils/exportConfig';
import type { useHome } from '@/pages/HomePage/hooks/useHome';
import {
  getRouteSeo,
  HOME_FAQ_SCHEMA,
  SOFTWARE_APP_SCHEMA,
  WEBSITE_SCHEMA
} from '@/shared/constants';
import { NotificationContainer } from '@/shared/ui/NotificationContainer';
import { Seo } from '@/shared/ui/Seo';
import { isFairyFEN, validateFENDetailed } from '@/shared/utils/fenParser';

import styles from './styles/workspace.module.scss';

interface DiagramWorkspaceProps {
  fairyPalette?: React.ComponentType<FairySymbolPaletteProps>;
  home: ReturnType<typeof useHome>;
  variant?: 'standard' | 'fairy';
  header?: React.ReactNode;
  children?: React.ReactNode;
  active?: boolean;
  editorHidden?: boolean;
}

export const DiagramWorkspace: React.FC<DiagramWorkspaceProps> = ({
  home,
  fairyPalette,
  variant = 'standard',
  header,
  children,
  active = true,
  editorHidden = false
}) => {
  const isFairyPage = variant === 'fairy';
  const [, setLocation] = useLocation();

  const handleDownloadClick = useCallback(() => {
    saveExportPageConfig({
      fen: home.fen,
      pieceStyle: home.pieceStyle,
      showCoords: true,
      showCoordinateBorder: true,
      showThinFrame: true,
      lightSquare: home.lightSquare,
      darkSquare: home.darkSquare,
      exportQuality: home.exportQuality,
      boardSize: home.boardSize,
      flipped: home.flipped,
      fileName: home.fileName
    });
  }, [
    home.fen,
    home.pieceStyle,
    home.lightSquare,
    home.darkSquare,
    home.exportQuality,
    home.boardSize,
    home.flipped,
    home.fileName
  ]);

  const { setFen } = home;
  const handleFenInput = useCallback(
    (value: string) => {
      if (
        !isFairyPage &&
        isFairyFEN(value) &&
        validateFENDetailed(value).isValid
      ) {
        setLocation(`/fairy-chess#position=${encodeURIComponent(value)}`);
      } else setFen(value);
    },
    [isFairyPage, setFen, setLocation]
  );

  return (
    <>
      <Seo
        {...getRouteSeo(isFairyPage ? '/fairy-chess' : '/')}
        schema={
          isFairyPage
            ? SOFTWARE_APP_SCHEMA
            : [WEBSITE_SCHEMA, SOFTWARE_APP_SCHEMA, HOME_FAQ_SCHEMA]
        }
      />
      {!header && (
        <h1 className={styles.pageTitle}>
          {isFairyPage
            ? 'Fairy Chess Diagram Editor'
            : 'Free Chess Diagram Generator — FEN to PNG, JPEG & SVG'}
        </h1>
      )}
      <div
        className={`page-container ${styles.workspace} ${isFairyPage ? '' : styles.homeWorkspace}`}
      >
        <div className={styles.content}>
          {header}
          <div className={styles.fenToolbar} hidden={editorHidden}>
            <FenToolbar
              fen={home.fen}
              setFen={handleFenInput}
              saveManualFen={home.saveManualFen}
              onNotification={home.handleNotification}
            />
          </div>
          <div className={styles.editorArea} hidden={editorHidden}>
            <div className={styles.editorSurface}>
              <ChessEditor
                fairyPalette={fairyPalette}
                variant={variant}
                workspaceActive={active}
                fen={home.fen}
                onFenChange={home.handleEditorFenChange}
                pieceStyle={home.pieceStyle}
                lightSquare={home.lightSquare}
                darkSquare={home.darkSquare}
                flipped={home.flipped}
                onFlip={home.handleFlip}
                onNotify={home.handleNotification}
                onDownload={handleDownloadClick}
                onCopyImage={home.handleCopyImage}
              />
            </div>
          </div>
          {children}
        </div>

        <NotificationContainer
          notifications={home.notifications}
          onRemove={home.removeNotification}
        />
      </div>
    </>
  );
};
