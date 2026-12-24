import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { logger } from '@/lib/platform/logger';
import type {
  Ack,
  OutboxItem,
  RemoteCard
} from '@/modules/history/store/historyDb';
import {
  type PulledCard,
  type PushItem,
  type PushResult,
  syncCards
} from '@/modules/history/sync/cloudSyncEngine';

import { card } from '@tests/security/historyOwnerSetup';

type Reply = Omit<PushResult, 'id'>;

const accepted: Reply = { status: 'ok', version: 9, card: null };

function cloud({
  pulled = [],
  waiting = [],
  reply = () => accepted
}: {
  pulled?: PulledCard[];
  waiting?: OutboxItem[];
  reply?: (item: PushItem) => Reply | null;
}) {
  let outbox = waiting;
  let seq = 0;
  const pulls: Array<[since: number, limit: number]> = [];
  const pushes: PushItem[][] = [];
  const applied: RemoteCard[][] = [];
  const acks: Ack[][] = [];
  const run = () =>
    syncCards(
      {
        outbox: async () => outbox,
        applyRemote: async (cards) => {
          applied.push(cards);
          return cards.map((remote) => remote.card);
        },
        acknowledge: async (done) => {
          acks.push(done);
          const ids = new Set(done.map(({ id }) => id));
          outbox = outbox.filter((item) => !ids.has(item.card.id));
        }
      },
      {
        pull: async (since, limit) => {
          pulls.push([since, limit]);
          return pulled.filter((item) => item.seq > since).slice(0, limit);
        },
        push: async (items) => {
          pushes.push(items);
          return items.flatMap((item) => {
            const answer = reply(item);
            return answer ? [{ id: item.id, ...answer }] : [];
          });
        }
      },
      { get: () => seq, set: (next) => (seq = next) }
    );
  return { run, pulls, pushes, applied, acks, cursor: () => seq };
}

const remote = (count: number): PulledCard[] =>
  Array.from({ length: count }, (_, index) => ({
    card: card(index + 1),
    version: 1,
    seq: index + 1
  }));
const queue = (count: number): OutboxItem[] =>
  Array.from({ length: count }, (_, index) => ({
    card: card(index + 1),
    version: index,
    token: index + 50
  }));

describe('receiving cards from the cloud', () => {
  for (const [count, pulls] of [
    [0, [[0, 500]]],
    [499, [[0, 500]]],
    [
      500,
      [
        [0, 500],
        [500, 500]
      ]
    ],
    [
      1001,
      [
        [0, 500],
        [500, 500],
        [1000, 500]
      ]
    ]
  ] as const)
    test(`${count} cards arrive once each in ${pulls.length} pages`, async () => {
      const state = cloud({ pulled: remote(count) });
      const changed = await state.run();
      assert.deepEqual(state.pulls, pulls);
      assert.deepEqual(
        changed.map(({ id }) => id),
        remote(count).map(({ seq }) => seq)
      );
      assert.equal(state.cursor(), count);
    });

  test('an unreadable card is passed over and not asked for again', async () => {
    const state = cloud({
      pulled: [
        { card: null, version: 4, seq: 3 },
        { card: card(2), version: 5, seq: 2 }
      ]
    });
    assert.deepEqual(await state.run(), [card(2)]);
    assert.deepEqual(state.applied, [[{ card: card(2), version: 5 }]]);
    assert.equal(state.cursor(), 3);
  });
});

describe('sending cards to the cloud', () => {
  test('nothing waiting sends nothing', async () => {
    const state = cloud({});
    assert.deepEqual(await state.run(), []);
    assert.deepEqual(state.pushes, []);
    assert.deepEqual(state.acks, []);
  });

  for (const [count, sizes] of [
    [1, [1]],
    [100, [100]],
    [101, [100, 1]],
    [250, [100, 100, 50]]
  ] as const)
    test(`${count} cards go out in batches of ${sizes.join(', ')}`, async () => {
      const state = cloud({ waiting: queue(count) });
      await state.run();
      assert.deepEqual(
        state.pushes.map((items) => items.length),
        sizes
      );
      assert.deepEqual(
        state.pushes.flat().map(({ id, base }) => [id, base]),
        queue(count).map((item) => [item.card.id, item.version])
      );
      assert.deepEqual(
        state.acks.flat(),
        queue(count).map((item) => ({
          id: item.card.id,
          version: 9,
          token: item.token
        }))
      );
    });

  test('a card changed elsewhere is merged and sent once more', async () => {
    const theirs = card(1, { title: 'theirs' });
    let tries = 0;
    const state = cloud({
      waiting: queue(2),
      reply: ({ id }) =>
        id === 1 && ++tries === 1
          ? { status: 'conflict', version: 7, card: theirs }
          : accepted
    });
    assert.deepEqual(await state.run(), [theirs]);
    assert.deepEqual(
      state.pushes.map((items) => items.map(({ id }) => id)),
      [[1, 2], [1]]
    );
    assert.deepEqual(
      state.acks.map((done) => done.map(({ id }) => id)),
      [[2], [1]]
    );
    assert.deepEqual(state.applied, [[{ card: theirs, version: 7 }], []]);
  });

  test('a card that is too large stays, is sent once and reported', async (t) => {
    const warn = t.mock.method(logger, 'warn', () => {});
    const state = cloud({
      waiting: queue(3),
      reply: ({ id }) =>
        id === 2 ? { status: 'too-large', version: 0, card: null } : accepted
    });
    await state.run();
    assert.deepEqual(
      state.pushes.map((items) => items.map(({ id }) => id)),
      [[1, 2, 3]]
    );
    assert.deepEqual(
      state.acks.flat().map(({ id }) => id),
      [1, 3]
    );
    assert.deepEqual(
      warn.mock.calls.map((call) => call.arguments),
      [['1 history cards are too large to sync and stay on this device.']]
    );
  });

  test('a sync without oversized cards warns about nothing', async (t) => {
    const warn = t.mock.method(logger, 'warn', () => {});
    await cloud({ waiting: queue(1) }).run();
    assert.equal(warn.mock.callCount(), 0);
  });

  test('a card that keeps conflicting is given up after five tries', async () => {
    const state = cloud({
      waiting: queue(1),
      reply: () => ({ status: 'conflict', version: 1, card: null })
    });
    assert.deepEqual(await state.run(), []);
    assert.equal(state.pushes.length, 5);
    assert.deepEqual(state.acks.flat(), []);
    assert.deepEqual(state.applied.flat(), []);
  });
});
