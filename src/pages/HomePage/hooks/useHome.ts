import { useCallback } from 'react';

import { useDraftAutosave } from '@/shared/hooks/useDraftAutosave';
import { useHistoryStore } from '@/shared/hooks/useHistoryStore';
import { useNotifications } from '@/shared/hooks/useNotifications';

import { useCopyBoardImage } from './useCopyBoardImage';
import { useHomeBoardState } from './useHomeBoardState';

export const useHome = (variant: 'standard' | 'fairy' = 'standard') => {
  // State
  const board = useHomeBoardState(variant);

  const { cardsRef, hydratedRef, setCards, save } = useHistoryStore();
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

  // Handlers
  const { setFlipped, setFen } = board;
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
    notifications,
    removeNotification,

    saveManualFen,

    handleFlip,
    handleEditorFenChange,
    handleNotification,
    handleCopyImage
  };
};
