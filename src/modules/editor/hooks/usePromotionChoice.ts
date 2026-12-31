import { useCallback, useState } from 'react';

import type { PreviewMove } from '@/lib/engines/core/types';
import type { BoardMoveOutcome } from '@/modules/analysis/tree/editorMoves';

import type { useInteractiveBoard } from './useInteractiveBoard';

interface Params {
  fen: string;
  commitPosition: ReturnType<typeof useInteractiveBoard>['commitPosition'];
  showAnimation: (move: PreviewMove) => void;
}

interface Question {
  fen: string;
  moves: readonly BoardMoveOutcome[];
}

export function usePromotionChoice({
  fen,
  commitPosition,
  showAnimation
}: Params) {
  const [question, setQuestion] = useState<Question | null>(null);
  const cancel = useCallback(() => setQuestion(null), []);
  const ask = useCallback(
    (moves: readonly BoardMoveOutcome[]) => setQuestion({ fen, moves }),
    [fen]
  );
  const choose = useCallback(
    ({ position, note, preview }: BoardMoveOutcome) => {
      cancel();
      commitPosition(position.board, position.metadata.fenMetadata, note);
      showAnimation(preview);
    },
    [cancel, commitPosition, showAnimation]
  );

  return {
    choices: question?.fen === fen ? question.moves : [],
    ask,
    choose,
    cancel
  };
}
