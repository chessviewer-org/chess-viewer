import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState
} from 'react';

import { useLatestRef } from '@/shared/hooks/useLatestRef';
import type { ActiveHistoryEntry } from '@/shared/types';
import {
  createDraftSession,
  type DraftSession
} from '@/shared/utils/draftSession';
import { validateFEN } from '@/shared/utils/fenParser';

const AUTOSAVE_DELAY_MS = 3000;

type Card = ActiveHistoryEntry;

interface Params {
  fen: string;
  cardsRef: RefObject<Card[]>;
  hydratedRef: RefObject<boolean>;
  setCards: Dispatch<SetStateAction<Card[]>>;
  save: (cards: Card[]) => void;
}

export function useDraftAutosave({
  fen,
  cardsRef,
  hydratedRef,
  setCards,
  save
}: Params) {
  const currentFenRef = useLatestRef(fen);

  const getFen = useCallback(() => currentFenRef.current, [currentFenRef]);
  const getHistory = useCallback(() => cardsRef.current, [cardsRef]);
  const [session] = useState<DraftSession>(() =>
    createDraftSession({
      delay: AUTOSAVE_DELAY_MS,
      getFen,
      getHistory,
      update: setCards,
      isValid: validateFEN
    })
  );

  const saveManualFen = useCallback((f: string) => session.save(f), [session]);

  useEffect(() => {
    const flush = (event: Event) => {
      if (event.type === 'visibilitychange' && !document.hidden) return;
      if (!hydratedRef.current) return;
      const pending = session.take();
      if (pending) setCards(pending);
      save(pending ?? cardsRef.current);
    };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, [session, save, cardsRef, hydratedRef, setCards]);

  useLayoutEffect(
    () => () => {
      const pending = session.take();
      session.dispose();
      if (pending && hydratedRef.current) save(pending);
    },
    [session, save, hydratedRef]
  );

  return { saveManualFen, notifyDragAction: session.notify };
}
