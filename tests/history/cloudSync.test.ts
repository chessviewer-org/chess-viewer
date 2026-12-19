import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { type ActiveHistoryEntry } from '@/lib/types';
import { type OutboxItem } from '@/modules/history/store/historyDb';
import { changeLifecycle } from '@/modules/history/store/historyLifecycle';
import {
  fingerprint,
  mergeEntries,
  revise
} from '@/modules/history/store/historyRevision';
import {
  type PulledCard,
  type PushItem,
  type PushResult,
  syncCards,
  type SyncServer,
  type SyncStore
} from '@/modules/history/sync/cloudSync';

import { captureConsole } from '@tests/support/globals';

import './historyFixtures';

describe('history cloud sync', () => {
  type Card = ActiveHistoryEntry;

  const FEN = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

  const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

  class Server implements SyncServer {
    rows = new Map<number, { card: Card; version: number; seq: number }>();
    seq = 0;
    online = true;

    private check() {
      if (!this.online) throw new Error('offline');
    }

    async push(items: PushItem[]): Promise<PushResult[]> {
      this.check();
      return items.map(({ id, base, card }) => {
        const row = this.rows.get(id);
        if (!row || row.version === base) {
          const version = (row?.version ?? 0) + 1;
          this.rows.set(id, { card: clone(card), version, seq: ++this.seq });
          return { id, status: 'ok', version, card: null };
        }
        return {
          id,
          status: 'conflict',
          version: row.version,
          card: clone(row.card)
        };
      });
    }

    async pull(since: number, limit: number): Promise<PulledCard[]> {
      this.check();
      return [...this.rows.values()]
        .filter((row) => row.seq > since)
        .sort((a, b) => a.seq - b.seq)
        .slice(0, limit)
        .map((row) => ({
          card: clone(row.card),
          version: row.version,
          seq: row.seq
        }));
    }
  }

  class Device implements SyncStore {
    cards = new Map<number, Card>();
    sync = new Map<
      number,
      { version: number; dirty: boolean; token: number }
    >();
    cursor = 0;

    edit(card: Card) {
      const previous = this.cards.get(card.id);
      const next = previous ? mergeEntries(card, previous) : card;
      this.cards.set(card.id, next);
      const state = this.sync.get(card.id);
      this.sync.set(card.id, {
        version: state?.version ?? 0,
        dirty: true,
        token: (state?.token ?? 0) + 1
      });
    }

    get(id: number): Card {
      return this.cards.get(id)!;
    }

    async outbox(): Promise<OutboxItem[]> {
      return [...this.sync.entries()].flatMap(([id, state]) =>
        state.dirty
          ? [
              {
                card: clone(this.get(id)),
                version: state.version,
                token: state.token
              }
            ]
          : []
      );
    }

    async applyRemote(remote: { card: Card; version: number }[]) {
      const changed: Card[] = [];
      for (const { card, version } of remote) {
        const previous = this.cards.get(card.id);
        const next = previous ? mergeEntries(card, previous) : card;
        const differs = fingerprint(next) !== fingerprint(card);
        if (!previous || fingerprint(previous) !== fingerprint(next)) {
          this.cards.set(card.id, next);
          changed.push(next);
        }
        const state = this.sync.get(card.id);
        this.sync.set(card.id, {
          version,
          dirty: differs || (state?.dirty ?? false),
          token: (state?.token ?? 0) + (differs ? 1 : 0)
        });
      }
      return changed;
    }

    async acknowledge(acks: { id: number; version: number; token: number }[]) {
      for (const ack of acks) {
        const state = this.sync.get(ack.id);
        if (!state) continue;
        this.sync.set(ack.id, {
          version: ack.version,
          dirty: state.token === ack.token ? false : state.dirty,
          token: state.token
        });
      }
    }

    run(server: Server) {
      return syncCards(this, server, {
        get: () => this.cursor,
        set: (seq) => {
          this.cursor = seq;
        }
      });
    }
  }

  function card(extra: Partial<Card> = {}): Card {
    return revise({
      id: 1,
      fen: FEN,
      createdAt: 1,
      lastActiveAt: 1,
      source: 'manual',
      isFavorite: false,
      ...extra
    });
  }

  async function connected() {
    const server = new Server();
    const a = new Device();
    const b = new Device();
    a.edit(card({ title: 'Start', tags: ['draft'] }));
    await a.run(server);
    await b.run(server);
    return { server, a, b };
  }

  test('a card created on one device reaches the other', async () => {
    const { a, b, server } = await connected();
    assert.equal(b.get(1).title, 'Start');
    assert.equal(server.rows.get(1)?.version, 1);
    assert.deepEqual(await a.outbox(), []);
    assert.deepEqual(await b.outbox(), []);
  });

  test('offline edits to different fields on two devices both survive in the cloud', async () => {
    const { server, a, b } = await connected();
    server.online = false;
    a.edit(revise({ ...a.get(1), title: 'Title from A' }, a.get(1)));
    b.edit(revise({ ...b.get(1), tags: ['from-b'] }, b.get(1)));
    await assert.rejects(a.run(server));
    server.online = true;
    await a.run(server);
    await b.run(server);
    await a.run(server);
    for (const device of [a, b]) {
      assert.equal(device.get(1).title, 'Title from A');
      assert.deepEqual(device.get(1).tags, ['from-b']);
    }
    assert.equal(server.rows.get(1)?.card.title, 'Title from A');
    assert.deepEqual(server.rows.get(1)?.card.tags, ['from-b']);
  });

  test('a stale device cannot overwrite the cloud; it merges and retries', async () => {
    const { server, a, b } = await connected();
    a.edit(revise({ ...a.get(1), note: 'Solution: 1.Qg7#' }, a.get(1)));
    await a.run(server);
    const stale = b.get(1);
    b.edit(revise({ ...stale, isFavorite: true }, stale));
    const before = server.rows.get(1)!.version;
    await syncCards(b, server, { get: () => 0, set: () => {} });
    const row = server.rows.get(1)!;
    assert.equal(row.card.note, 'Solution: 1.Qg7#');
    assert.equal(row.card.isFavorite, true);
    assert.ok(row.version > before);
  });

  test('the same field edited on two devices converges and keeps the losing text', async () => {
    const { server, a, b } = await connected();
    server.online = false;
    a.edit(revise({ ...a.get(1), title: 'Problem A' }, a.get(1), 'dev-a'));
    b.edit(revise({ ...b.get(1), title: 'Problem B' }, b.get(1), 'dev-b'));
    server.online = true;
    await a.run(server);
    await b.run(server);
    await a.run(server);
    assert.equal(a.get(1).title, b.get(1).title);
    assert.equal(server.rows.get(1)?.card.title, a.get(1).title);
    const kept = [
      a.get(1).title,
      ...(a.get(1).conflicts ?? []).map((c) => c.value)
    ];
    assert.deepEqual(kept.sort(), ['Problem A', 'Problem B']);
    assert.deepEqual(a.get(1).conflicts, b.get(1).conflicts);
  });

  test('archiving on one device while another edits keeps the card archived with the edit', async () => {
    const { server, a, b } = await connected();
    server.online = false;
    a.edit(changeLifecycle([a.get(1)], [1], 'archived')[0]!);
    b.edit(revise({ ...b.get(1), note: 'New idea' }, b.get(1)));
    server.online = true;
    await a.run(server);
    await b.run(server);
    await a.run(server);
    for (const device of [a, b]) {
      assert.equal(device.get(1).state, 'archived');
      assert.equal(device.get(1).note, 'New idea');
    }
  });

  test('a deleted card stays deleted when an old offline copy comes back', async () => {
    const { server, a, b } = await connected();
    a.edit(changeLifecycle([a.get(1)], [1], 'deleted')[0]!);
    await a.run(server);
    const old = clone(b.get(1));
    const c = new Device();
    c.edit(old);
    await c.run(server);
    await b.run(server);
    assert.equal(server.rows.get(1)?.card.state, 'deleted');
    assert.equal(b.get(1).state, 'deleted');
    assert.equal(c.get(1).state, 'deleted');
  });

  test('an edit made while a push is in flight stays queued for the next round', async () => {
    const { server, a } = await connected();
    a.edit(revise({ ...a.get(1), title: 'First' }, a.get(1)));
    const [item] = await a.outbox();
    const [result] = await server.push([
      { id: 1, base: item!.version, card: item!.card }
    ]);
    a.edit(revise({ ...a.get(1), title: 'Second' }, a.get(1)));
    await a.acknowledge([
      { id: 1, version: result!.version, token: item!.token }
    ]);
    assert.equal((await a.outbox()).length, 1);
    await a.run(server);
    assert.equal(server.rows.get(1)?.card.title, 'Second');
    assert.deepEqual(await a.outbox(), []);
  });

  test('a wrong local base version recovers through a conflict instead of looping', async () => {
    const { server, a } = await connected();
    a.edit(revise({ ...a.get(1), title: 'Recovered' }, a.get(1)));
    a.sync.set(1, { ...a.sync.get(1)!, version: 99 });
    await a.run(server);
    assert.equal(server.rows.get(1)?.card.title, 'Recovered');
    assert.deepEqual(await a.outbox(), []);
  });

  test('a card the server rejects as too large stays queued without blocking others', async (context) => {
    const warned = captureConsole(context, 'warn');
    const { server, a } = await connected();
    const push = server.push.bind(server);
    server.push = async (items) =>
      (await push(items.filter((item) => item.id !== 2))).concat(
        items
          .filter((item) => item.id === 2)
          .map((item) => ({
            id: item.id,
            status: 'too-large' as const,
            version: 0,
            card: null
          }))
      );
    a.edit(card({ id: 2, title: 'Huge' }));
    a.edit(revise({ ...a.get(1), title: 'Small edit' }, a.get(1)));
    await a.run(server);
    assert.equal(server.rows.get(1)?.card.title, 'Small edit');
    assert.equal(server.rows.has(2), false);
    assert.deepEqual(
      (await a.outbox()).map((item) => item.card.id),
      [2]
    );
    assert.deepEqual(warned(), [
      '1 history cards are too large to sync and stay on this device.'
    ]);
  });
});
