import { useCallback, useState } from 'react';

import { useDraftAutosave } from '@/modules/editor/hooks/useDraftAutosave';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import { useNotifications } from '@/ui/hooks/useNotifications';

import { useCopyBoardImage } from './useCopyBoardImage';
import { useHomeBoardState } from './useHomeBoardState';
import type { PositionReplacement } from './useInteractiveBoard';

export const useHome = (variant: 'standard' | 'fairy' = 'standard') => {
  const board = useHomeBoardState(variant);

  const { cards, cardsRef, hydratedRef, setCards, save } = useHistoryStore();
  const { saveManualFen, notifyDragAction } = useDraftAutosave({
    fen: board.fen,
    cardsRef,
    hydratedRef,
    setCards,
    save
  });

  const { notifications, error, info, warning, removeNotification } =
    useNotifications();

  const handleCopyImage = useCopyBoardImage(board, error);

  const { fen, setFlipped, setFen } = board;
  const [replacement, setReplacement] = useState<PositionReplacement | null>(
    null
  );
  const replaceFen = useCallback(
    (after: string) => {
      setReplacement({ before: fen, after });
      setFen(after);
    },
    [fen, setFen]
  );
  const handleFlip = useCallback(() => {
    setFlipped((prev) => !prev);
  }, [setFlipped]);

  const handleEditorFenChange = useCallback(
    (newFen: string) => {
      setFen(newFen);
      notifyDragAction();
    },
    [setFen, notifyDragAction]
  );

  const handleNotification = useCallback(
    (message: string, type: 'error' | 'warning' | 'info') => {
      if (type === 'error') error(message);
      else if (type === 'warning') warning(message);
      else info(message);
    },
    [error, warning, info]
  );

  return {
    ...board,
    replacement,
    replaceFen,
    notifications,
    removeNotification,

    saveManualFen,
    cards,
    setCards,

    handleFlip,
    handleEditorFenChange,
    handleNotification,
    handleCopyImage
  };
};
