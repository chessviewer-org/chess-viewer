import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

import { sortByMostRecent } from '@/lib/history/entries';
import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { logger } from '@/lib/platform/logger';
import { reportStorageFailure } from '@/lib/platform/storageHealth';
import { whenIdle } from '@/lib/platform/whenIdle';
import type { ActiveHistoryEntry } from '@/lib/types';
import {
  accountOwner,
  subscribeAccountOwner
} from '@/modules/auth/core/accountOwner';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';
import { autoArchive } from '@/modules/history/store/historyLifecycle';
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
const LOAD_RETRY_MS = 1000;
const MAX_LOAD_RETRY_MS = 30_000;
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
  const [owner, setOwner] = useState(accountOwner);

  useLayoutEffect(
    () =>
      subscribeAccountOwner((next, previous) => {
        if (hydratedRef.current)
          void writeCards(cardsRef.current, previous).catch((err: unknown) =>
            reportStorageFailure('History save failed', err)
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
    let retry: ReturnType<typeof setTimeout> | undefined;
    const load = (retryDelay: number) => {
      loadCards()
        .then((stored) => {
          if (!isMounted) return;
          rememberPersisted(stored);
          setCards((prev) => {
            const next = sortByMostRecent(mergeNewest(prev, stored));
            return sameCards(next, prev) ? prev : next;
          });
          setIsHydrated(true);
          whenIdle(() => withCloudSync((sync) => sync.startCloudSync()));
        })
        .catch((err: unknown) => {
          logger.error('History load failed:', err);
          if (!isMounted) return;
          retry = setTimeout(
            () => load(Math.min(retryDelay * 2, MAX_LOAD_RETRY_MS)),
            retryDelay
          );
        });
    };
    load(LOAD_RETRY_MS);
    return () => {
      isMounted = false;
      clearTimeout(retry);
    };
  }, [owner]);

  const save = useCallback((next: Card[]) => {
    void persistHistory(next).then(() =>
      withCloudSync((sync) => sync.scheduleCloudSync())
    );
  }, []);

  useEffect(() => {
    if (!isHydrated || accountOwner() !== owner) return;
    rememberLatestCards(cards);
    const timer = setTimeout(() => {
      if (accountOwner() === owner) save(cards);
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
      const reloadOwner = accountOwner();
      void loadCards()
        .then((stored) => {
          if (accountOwner() !== reloadOwner) return;
          const next = reconcileWithStore(cardsRef.current, stored);
          rememberPersisted(stored);
          if (!sameCards(next, cardsRef.current)) setCards(next);
        })
        .catch((err: unknown) => logger.error('History refresh failed:', err));
    });
  }, [isHydrated, cardsRef]);

  return { cards, setCards, isHydrated, cardsRef, hydratedRef, save };
}
