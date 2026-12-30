import { isFairyFEN, validateFENDetailed } from 'problemist/fairy';
import {
  type ComponentType,
  type ReactNode,
  type Ref,
  useCallback
} from 'react';

import { getRouteSeo } from '@/config/seo/seoRoutes';
import { SOFTWARE_APP_SCHEMA, WEBSITE_SCHEMA } from '@/config/seo/seoSchemas';
import { t } from '@/lib/language/translate';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import type { BoardMarks } from '@/modules/board/boardMarks';
import {
  type BoardMarksHandle,
  ChessEditor
} from '@/modules/editor/components/ChessEditor';
import { FenToolbar } from '@/modules/editor/fen/components/FenToolbar';
import type { useHome } from '@/modules/editor/hooks/useHome';
import { saveExportPageConfig } from '@/modules/export/exportConfig';
import type { FairySymbolPaletteProps } from '@/modules/fairy/SymbolPalette/FairySymbolPalette';
import { classNames } from '@/ui/classNames';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { Seo } from '@/ui/Seo';

import styles from './styles/workspace.module.scss';

interface DiagramWorkspaceProps {
  fairyPalette?: ComponentType<FairySymbolPaletteProps>;
  home: ReturnType<typeof useHome>;
  variant?: 'standard' | 'fairy';
  header?: ReactNode;
  children?: ReactNode;
  active?: boolean;
  editorHidden?: boolean;
  marksRef?: Ref<BoardMarksHandle>;
}

export function DiagramWorkspace({
  home,
  fairyPalette,
  variant = 'standard',
  header,
  children,
  active = true,
  editorHidden = false,
  marksRef
}: DiagramWorkspaceProps) {
  const isFairyPage = variant === 'fairy';
  const setLocation = useNavigate();

  const handleDownloadClick = useCallback(
    (marks: BoardMarks) => {
      saveExportPageConfig({
        fen: home.fen,
        pieceStyle: home.pieceStyle,
        showCoords: true,
        showThinFrame: true,
        lightSquare: home.lightSquare,
        darkSquare: home.darkSquare,
        flipped: home.flipped,
        marks,
        showMarks: true
      });
    },
    [home.fen, home.pieceStyle, home.lightSquare, home.darkSquare, home.flipped]
  );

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
            : [WEBSITE_SCHEMA, SOFTWARE_APP_SCHEMA]
        }
      />
      {!header && (
        <h1 className={styles.pageTitle}>
          {isFairyPage
            ? t('Fairy Chess Diagram Editor')
            : t('Free Chess Diagram Generator — FEN to PNG, JPEG & SVG')}
        </h1>
      )}
      <div
        className={classNames(
          'page-container',
          styles.workspace,
          !isFairyPage && styles.homeWorkspace
        )}
      >
        <div className={styles.content}>
          {header}
          <div className={styles.fenToolbar} hidden={editorHidden}>
            <FenToolbar
              fen={home.fen}
              setFen={handleFenInput}
              replaceFen={home.replaceFen}
              saveManualFen={home.saveManualFen}
              cards={home.cards}
              setCards={home.setCards}
              onNotification={home.handleNotification}
            />
          </div>
          <div className={styles.editorArea} hidden={editorHidden}>
            <div className={styles.editorSurface}>
              <ChessEditor
                marksRef={marksRef}
                fairyPalette={fairyPalette}
                variant={variant}
                workspaceActive={active}
                fen={home.fen}
                replacement={home.replacement}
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
}
