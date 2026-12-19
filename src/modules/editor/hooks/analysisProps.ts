import type { BoardArrow } from '@/lib/engines/core/arrows';
import type { Notify } from '@/lib/engines/core/types';
import type { AnalysisProps } from '@/modules/editor/components/EditorSidePanel';

import type { useAnalysisPanel } from './useAnalysisPanel';
import type { useEditorBoard } from './useEditorBoard';
import type { useEditorCommands } from './useEditorCommands';

interface Params {
  fen: string;
  active: boolean;
  rulesEnabled: boolean;
  onRulesChange: (enabled: boolean) => void;
  analysis: ReturnType<typeof useAnalysisPanel>;
  editor: ReturnType<typeof useEditorBoard>;
  commands: ReturnType<typeof useEditorCommands>;
  onNotify: Notify | undefined;
  onArrows: (arrows: readonly BoardArrow[]) => void;
  appearance: Pick<
    AnalysisProps,
    'pieceStyle' | 'lightSquare' | 'darkSquare' | 'flipped'
  >;
}

export function buildAnalysisProps({
  fen,
  active,
  rulesEnabled,
  onRulesChange,
  analysis,
  editor,
  commands,
  onNotify,
  onArrows,
  appearance
}: Params): AnalysisProps {
  const { history, tree } = editor;
  return {
    history: {
      tree,
      onSelect: commands.jumpToNode,
      onEdit: (action) => {
        commands.resetView();
        history.editHistory(action);
      },
      onRestore: () => {
        commands.resetView();
        history.restoreHistoryEdit();
      },
      canRestore: history.canRestoreHistoryEdit
    },
    onPlay: commands.playEngineLine,
    fen,
    active,
    rulesEnabled,
    onRulesChange,
    id: analysis.panelId,
    closing: analysis.closing,
    entering: analysis.mounted,
    onClose: analysis.close,
    onNotify,
    onArrows,
    ...appearance
  };
}
