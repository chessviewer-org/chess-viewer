import { sortByMostRecent } from '@chessviewer-org/chess-viewer';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { logger } from '@/lib/platform/logger';
import type { ActiveHistoryEntry } from '@/lib/types';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';
import { autoArchive } from '@/modules/history/store/historyLifecycle';
import {
  historyOwner,
  subscribeHistoryOwner
} from '@/modules/history/store/historyOwner';
import { mergeNewest } from '@/modules/history/store/historyRevision';
import {
  latestCards,
  persistHistory,
  reconcileWithStore,
  rememberLatestCards,
  rememberPersisted,
  sameCards,
  subscribeHistoryChanges
} from '@/modules/history/store/historyUtils';
import type * as CloudSync from '@/modules/history/sync/cloudSync';

const PERSIST_DELAY_MS = 500;
const AUTO_ARCHIVE_INTERVAL_MS = 3_600_000;

type Card = ActiveHistoryEntry;

function withCloudSync(run: (sync: typeof CloudSync) => void): void {
  void import('@/modules/history/sync/cloudSync')
    .then(run)
    .catch((err: unknown) => logger.error('Cloud sync unavailable:', err));
}

export function useHistoryStore() {
  const [cards, setCards] = useState<Card[]>(() => latestCards() ?? []);
  const [isHydrated, setIsHydrated] = useState(() => latestCards() !== null);

  const cardsRef = useLatestRef(cards);
  const hydratedRef = useLatestRef(isHydrated);
  const [owner, setOwner] = useState(historyOwner);

  useLayoutEffect(
    () =>
      subscribeHistoryOwner((next, previous) => {
        if (hydratedRef.current)
          void writeCards(cardsRef.current, previous).catch((err: unknown) =>
            logger.error('History save failed:', err)
          );
        cardsRef.current = [];
        hydratedRef.current = false;
        setOwner(next);
        setCards([]);
        setIsHydrated(false);
      }),
    [cardsRef, hydratedRef]
  );

  useLayoutEffect(() => {
    let isMounted = true;
    loadCards()
      .then((stored) => {
        if (!isMounted) return;
        rememberPersisted(stored);
        setCards((prev) => {
          const next = sortByMostRecent(
            prev.length > 0 ? mergeNewest(prev, stored) : stored
          );
          return sameCards(next, prev) ? prev : next;
        });
        setIsHydrated(true);
        withCloudSync((sync) => sync.startCloudSync());
      })
      .catch((err: unknown) => logger.error('History load failed:', err));
    return () => {
      isMounted = false;
    };
  }, [owner]);

  const save = useCallback((next: Card[]) => {
    const saveOwner = historyOwner();
    void persistHistory(next).then((adopted) => {
      withCloudSync((sync) => sync.scheduleCloudSync());
      if (adopted.length === 0 || historyOwner() !== saveOwner) return;
      setCards((prev) => {
        const merged = sortByMostRecent(mergeNewest(adopted, prev));
        return sameCards(merged, prev) ? prev : merged;
      });
    });
  }, []);

  useEffect(() => {
    if (!isHydrated || historyOwner() !== owner) return;
    rememberLatestCards(cards);
    const timer = setTimeout(() => {
      if (historyOwner() === owner) save(cards);
    }, PERSIST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [cards, isHydrated, owner, save]);

  useEffect(() => {
    if (!isHydrated) return;
    const run = () => {
      const result = autoArchive(cardsRef.current);
      if (result.archivedCount > 0) setCards(result.cards);
    };
    run();
    const intervalId = setInterval(run, AUTO_ARCHIVE_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [isHydrated, cardsRef]);

  useEffect(() => {
    if (!isHydrated) return;
    return subscribeHistoryChanges(() => {
      const reloadOwner = historyOwner();
      void loadCards()
        .then((stored) => {
          if (historyOwner() !== reloadOwner) return;
          const next = reconcileWithStore(cardsRef.current, stored);
          rememberPersisted(stored);
          if (!sameCards(next, cardsRef.current)) setCards(next);
        })
        .catch((err: unknown) => logger.error('History refresh failed:', err));
    });
  }, [isHydrated, cardsRef]);

  return { cards, setCards, isHydrated, cardsRef, hydratedRef, save };
}
