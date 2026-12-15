import { type ComponentType, lazy, memo, Suspense, useState } from 'react';

import { SlidersHorizontal } from '@/assets/icons';
import { BoardTools } from '@/components/interactions/Editor/components/BoardTools';
import { useDatabasePanel } from '@/components/interactions/Editor/database/hooks/useDatabasePanel';
import { buildAnalysisProps } from '@/components/interactions/Editor/hooks/analysisProps';
import { readSnapshotArrows } from '@/components/interactions/Editor/hooks/snapshotArrows';
import { useAnalysisPanel } from '@/components/interactions/Editor/hooks/useAnalysisPanel';
import { useBoardTransforms } from '@/components/interactions/Editor/hooks/useBoardTransforms';
import { useDragState } from '@/components/interactions/Editor/hooks/useDragState';
import { useEditorBoard } from '@/components/interactions/Editor/hooks/useEditorBoard';
import { useEditorCommands } from '@/components/interactions/Editor/hooks/useEditorCommands';
import { useEditorSelection } from '@/components/interactions/Editor/hooks/useEditorSelection';
import { useMoveAnimation } from '@/components/interactions/Editor/hooks/useMoveAnimation';
import { useShareDialog } from '@/components/interactions/Editor/hooks/useShareDialog';
import styles from '@/components/interactions/Editor/styles/chess-editor.module.scss';
import { CompositionLegend } from '@/components/interactions/FairySetup/CompositionLegend';
import type { FairySymbolPaletteProps } from '@/components/interactions/PiecePalette/FairySymbolPalette';
import type { BoardArrow } from '@/engines/core/arrows';
import type { Notify } from '@/engines/core/types';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';
import { validateFEN } from '@/shared/utils/fenParser';

import { CommandBar } from './CommandBar';
import { EditorBoardStage } from './EditorBoardStage';
import { EditorSidePanel } from './EditorSidePanel';
import { PositionDetails } from './PositionDetails';

const PopeyeMoveChoices = lazy(() =>
  import('@/components/interactions/Analysis/components/PopeyeMoveChoices').then(
    ({ PopeyeMoveChoices: component }) => ({ default: component })
  )
);

interface ChessEditorProps {
  fen: string;
  variant?: 'standard' | 'fairy';
  fairyPalette?: ComponentType<FairySymbolPaletteProps> | undefined;
  workspaceActive?: boolean;
  onFenChange: (fen: string) => void;
  pieceStyle: string;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  onFlip: () => void;
  onDownload: () => void;
  onCopyImage: () => Promise<boolean>;
  onNotify?: Notify;
}

export const ChessEditor = memo(function ChessEditor({
  fen,
  variant = 'standard',
  fairyPalette,
  workspaceActive = true,
  onFenChange,
  pieceStyle,
  lightSquare,
  darkSquare,
  flipped,
  onFlip,
  onDownload,
  onCopyImage,
  onNotify
}: ChessEditorProps) {
  const [rulesEnabled, setRulesEnabled] = useLocalStorage(
    `enforce-rules-${variant}`,
    false
  );
  const [positionDetailsOpen, setPositionDetailsOpen] = useState(false);
  const animation = useMoveAnimation();
  const select = useEditorSelection(fen);
  const analysis = useAnalysisPanel(variant, {
    clearSelection: select.clearSelection,
    clearAnimation: animation.clear
  });
  const [arrows, setArrows] = useState<readonly BoardArrow[]>(() =>
    analysis.open ? readSnapshotArrows(variant, fen) : []
  );
  const enforcing = workspaceActive && rulesEnabled;
  const editor = useEditorBoard({
    fen,
    variant,
    pieceStyle,
    enforcing,
    onFenChange,
    onNotify,
    select,
    animation
  });
  const commands = useEditorCommands({
    editor,
    select,
    animation,
    analysis,
    onFlip
  });
  const { drop, remove, pieceImages, popeyeMoves, history } = editor;
  const { clearSelection } = select;
  const activeTool =
    analysis.open || (enforcing && select.tool === 'erase')
      ? null
      : select.tool;
  const { tree } = editor;
  const currentPosition = tree.nodes[tree.current]?.position.metadata;
  const hasProblemSquareReferences =
    tree.nodes[tree.current]?.position.metadata.commands?.some(({ keyword }) =>
      ['condition', 'option', 'sstipulation', 'twin', 'zeroposition'].includes(
        keyword
      )
    ) ?? false;
  const transforms = useBoardTransforms({ editor, fen, clearSelection });

  const { DragProvider: Provider, onDragEnd } = useDragState({
    handlePieceDrop: drop
  });
  const databaseSearch = useDatabasePanel(fen, variant, onNotify);
  const { openShare, shareDialog } = useShareDialog(fen, onNotify);

  const commandBar = (
    <CommandBar
      onUndo={commands.undo}
      onRedo={commands.redo}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      onFlip={onFlip}
      onCopyImage={onCopyImage}
      onShare={openShare}
      onDownload={onDownload}
      onToggleAnalysis={analysis.toggle}
      analysisOpen={analysis.open && !analysis.closing}
      analysisPanelId={analysis.panelId}
    />
  );

  const analysisProps = buildAnalysisProps({
    fen,
    active: analysis.open && workspaceActive,
    rulesEnabled,
    onRulesChange: (enabled) => {
      commands.resetView();
      select.clearTool();
      setRulesEnabled(enabled);
    },
    analysis,
    editor,
    commands,
    onNotify,
    onArrows: setArrows,
    appearance: { pieceStyle, lightSquare, darkSquare, flipped }
  });

  const boardTools = (
    <BoardTools
      board={editor.board}
      tool={activeTool}
      enforcing={enforcing}
      hasProblemSquareReferences={hasProblemSquareReferences}
      hasMarks={select.marks > 0}
      onToggleTool={select.toggleTool}
      onMirror={transforms.mirror}
      onRotate={transforms.rotate}
      onShift={transforms.shift}
      onSwap={transforms.swap}
      onReverse={transforms.reverse}
      onClearMarks={select.clearMarks}
    />
  );

  return (
    <Provider onDragStart={clearSelection} onDragEnd={onDragEnd}>
      <div
        data-palette-mode={variant}
        data-snapshot-arrows={
          analysis.open && arrows.length
            ? JSON.stringify({ fen, arrows })
            : undefined
        }
        data-analysis-open={analysis.open}
        data-analysis-closing={analysis.closing}
        role="presentation"
        className={styles.editorRoot}
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            !event.target.closest('[data-keep-selection]')
          )
            clearSelection();
        }}
      >
        <div className={styles.editorCommandbarTop}>
          <div className={styles.editorCommandbarRow}>{commandBar}</div>
          <div className={styles.editorCommandbarSeparator} />
        </div>

        <div className={styles.editorMainRow}>
          <EditorBoardStage
            board={editor.board}
            pieceImages={pieceImages}
            lightSquare={lightSquare}
            darkSquare={darkSquare}
            flipped={flipped}
            animated={animation.animated}
            onAnimationDone={animation.finish}
            pending={popeyeMoves.pending}
            arrows={analysis.open ? arrows : undefined}
            interaction={{
              onPieceDrop: drop,
              onSquareSelect: commands.selectSquare,
              selectedSquare: select.selectedSquare,
              tool: activeTool,
              onMarksChange: select.setMarks,
              destinations: editor.hints,
              onPieceRemove: remove,
              onKeyboardApi: select.registerKeyboardApi,
              onKeyboardInteraction: select.clearPointerSelection
            }}
          />
          <EditorSidePanel
            variant={variant}
            fairyPalette={fairyPalette}
            commandBar={commandBar}
            databaseSearch={databaseSearch}
            analysisOpen={analysis.open}
            analysisMounted={analysis.mounted}
            analysisProps={analysisProps}
            previousMove={popeyeMoves.previousMove}
            pieceStyle={pieceStyle}
            pieceImages={pieceImages}
            pieceError={editor.pieceError}
            selectedPiece={select.selectedPalettePiece}
            onKeyboardPick={select.pickFromPalette}
            onSelectPiece={select.togglePalettePiece}
            boardTools={boardTools}
            positionDetails={
              <button
                type="button"
                className={styles.editorPositionDetails}
                data-keep-selection=""
                aria-haspopup="dialog"
                disabled={!validateFEN(fen)}
                onClick={() => setPositionDetailsOpen(true)}
              >
                <span className={styles.editorPositionDetailsLabel}>
                  <SlidersHorizontal aria-hidden="true" />
                  Position Details
                </span>
                {!currentPosition?.commands && (
                  <span className={styles.editorSideToMove}>
                    {currentPosition?.fenMetadata.startsWith('b ')
                      ? 'Black to move'
                      : 'White to move'}
                  </span>
                )}
              </button>
            }
          />
        </div>

        <CompositionLegend fen={fen} pieceImages={pieceImages} />
        <div className={styles.editorDbRow}>
          <div className={styles.editorDbContent}>{databaseSearch}</div>
        </div>

        {popeyeMoves.choices.length > 1 && (
          <Suspense fallback={null}>
            <PopeyeMoveChoices
              moves={popeyeMoves.choices}
              onPick={popeyeMoves.choose}
              onCancel={popeyeMoves.cancel}
            />
          </Suspense>
        )}
        {shareDialog}
        {positionDetailsOpen && validateFEN(fen) && (
          <PositionDetails
            fen={fen}
            board={editor.board}
            onClose={() => setPositionDetailsOpen(false)}
            onApply={(metadata) => {
              commands.resetView();
              history.commitPosition(editor.board, metadata, {
                kind: 'position',
                text: 'Position details',
                description:
                  'Changed the side to move, castling rights, or en passant target.'
              });
              setPositionDetailsOpen(false);
            }}
          />
        )}
      </div>
    </Provider>
  );
});

ChessEditor.displayName = 'ChessEditor';
