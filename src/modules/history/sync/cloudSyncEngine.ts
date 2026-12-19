import { logger } from '@/lib/platform/logger';
import type { ActiveHistoryEntry } from '@/lib/types';
import type {
  Ack,
  OutboxItem,
  RemoteCard
} from '@/modules/history/store/historyDb';

export type Card = ActiveHistoryEntry;

export interface PushItem {
  id: number;
  base: number;
  card: Card;
}

export interface PushResult {
  id: number;
  status: 'ok' | 'conflict' | 'too-large';
  version: number;
  card: Card | null;
}

export interface PulledCard {
  card: Card | null;
  version: number;
  seq: number;
}

export interface SyncServer {
  push: (items: PushItem[]) => Promise<PushResult[]>;
  pull: (since: number, limit: number) => Promise<PulledCard[]>;
}

export interface SyncStore {
  outbox: () => Promise<OutboxItem[]>;
  applyRemote: (cards: RemoteCard[]) => Promise<Card[]>;
  acknowledge: (acks: Ack[]) => Promise<void>;
}

export interface SyncCursor {
  get: () => number;
  set: (seq: number) => void;
}

export class AccountChangedError extends Error {
  constructor() {
    super('The signed-in account changed during history sync.');
    this.name = 'AccountChangedError';
  }
}

export function bindSyncToAccount(
  store: SyncStore,
  server: SyncServer,
  isCurrent: () => boolean
): { store: SyncStore; server: SyncServer } {
  const guard =
    <Args extends unknown[], Result>(run: (...args: Args) => Promise<Result>) =>
    (...args: Args): Promise<Result> =>
      isCurrent() ? run(...args) : Promise.reject(new AccountChangedError());
  return {
    store: {
      outbox: guard(store.outbox),
      applyRemote: guard(store.applyRemote),
      acknowledge: guard(store.acknowledge)
    },
    server: { push: guard(server.push), pull: guard(server.pull) }
  };
}

const PULL_PAGE = 500;
const PUSH_BATCH = 100;
const MAX_PUSH_ROUNDS = 5;

export async function syncCards(
  store: SyncStore,
  server: SyncServer,
  cursor: SyncCursor
): Promise<Card[]> {
  const changed = new Map<number, Card>();
  const keep = (cards: Card[]) => {
    for (const card of cards) changed.set(card.id, card);
  };

  for (;;) {
    const page = await server.pull(cursor.get(), PULL_PAGE);
    if (page.length === 0) break;
    keep(
      await store.applyRemote(
        page.flatMap(({ card, version }) => (card ? [{ card, version }] : []))
      )
    );
    cursor.set(
      page.reduce((max, item) => Math.max(max, item.seq), cursor.get())
    );
    if (page.length < PULL_PAGE) break;
  }

  const rejected = new Set<number>();
  for (let round = 0; round < MAX_PUSH_ROUNDS; round++) {
    const outbox = (await store.outbox()).filter(
      (item) => !rejected.has(item.card.id)
    );
    if (outbox.length === 0) break;
    for (let start = 0; start < outbox.length; start += PUSH_BATCH) {
      const batch = outbox.slice(start, start + PUSH_BATCH);
      const tokens = new Map(batch.map((item) => [item.card.id, item.token]));
      const results = await server.push(
        batch.map((item) => ({
          id: item.card.id,
          base: item.version,
          card: item.card
        }))
      );
      for (const result of results)
        if (result.status === 'too-large') rejected.add(result.id);
      await store.acknowledge(
        results.flatMap((result) => {
          const token = tokens.get(result.id);
          return result.status === 'ok' && token !== undefined
            ? [{ id: result.id, version: result.version, token }]
            : [];
        })
      );
      keep(
        await store.applyRemote(
          results.flatMap((result) =>
            result.status === 'conflict' && result.card
              ? [{ card: result.card, version: result.version }]
              : []
          )
        )
      );
    }
  }

  if (rejected.size > 0)
    logger.warn(
      `${rejected.size} history cards are too large to sync and stay on this device.`
    );
  return [...changed.values()];
}
