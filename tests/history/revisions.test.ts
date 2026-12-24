import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import type { ActiveHistoryEntry, Revision } from '@/lib/types';
import {
  compareRevisions,
  fingerprint,
  getDeviceId,
  isConcurrent,
  newestRevision,
  nextRevision,
  observeCard,
  pickWinner,
  revisionsOf
} from '@/modules/history/sync/revisionVector';

import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const rev = (c: number, a: string, v: Record<string, number>): Revision => ({
  c,
  a,
  v
});

const card = (extra: Partial<ActiveHistoryEntry>): ActiveHistoryEntry => ({
  id: 1,
  fen: '8/8/8/8/8/8/8/8 w - - 0 1',
  createdAt: 1,
  lastActiveAt: 1,
  source: 'manual',
  isFavorite: false,
  ...extra
});

describe('device identity', () => {
  afterEach(restoreStubs);

  test('is created once without randomUUID and kept in storage', (t) => {
    t.mock.method(Math, 'random', () => 0.5);
    const storage = memoryStorage();
    stubGlobal('localStorage', storage);
    stubGlobal('crypto', {});
    const id = getDeviceId();
    assert.match(id, /^[\da-z]{8,}-i$/);
    assert.equal(storage.getItem('chessviewer-device-id'), id);
    storage.clear();
    assert.equal(getDeviceId(), id);
    assert.equal(storage.getItem('chessviewer-device-id'), null);
  });
});

describe('revision order', () => {
  afterEach(restoreStubs);

  test('a revision that has seen the other one wins whatever its counter', () => {
    const base = rev(9, 'phone', { phone: 9 });
    const merged = rev(3, 'laptop', { phone: 9, laptop: 3 });
    assert.equal(compareRevisions(merged, base), 1);
    assert.equal(compareRevisions(base, merged), -1);
    assert.equal(isConcurrent(base, merged), false);
  });

  test('concurrent revisions fall back to the counter and then the device', () => {
    const phone = rev(4, 'phone', { phone: 4 });
    const laptop = rev(6, 'laptop', { laptop: 6 });
    assert.equal(isConcurrent(phone, laptop), true);
    assert.equal(compareRevisions(phone, laptop), -2);
    assert.equal(compareRevisions(laptop, phone), 2);

    const tied = rev(4, 'laptop', { laptop: 4 });
    assert.equal(compareRevisions(tied, phone), -1);
    assert.equal(compareRevisions(phone, tied), 1);
    assert.equal(compareRevisions(phone, phone), 0);
  });

  test('an existing revision beats a missing one', () => {
    const present = rev(1, 'phone', { phone: 1 });
    assert.equal(compareRevisions(present, undefined), 1);
    assert.equal(compareRevisions(undefined, present), -1);
    assert.equal(compareRevisions(undefined, undefined), 0);
  });

  test('the newest revision of a card comes from any group', () => {
    const newest = rev(8, 'phone', { phone: 8 });
    const revs = {
      title: rev(5, 'phone', { phone: 5 }),
      note: newest,
      tags: rev(2, 'phone', { phone: 2 })
    };
    assert.deepEqual(newestRevision(card({ revs })), newest);
    assert.equal(newestRevision(card({})), undefined);
  });

  test('malformed stored revisions are ignored', () => {
    const valid = rev(1, 'phone', { phone: 1 });
    const revs = {
      title: valid,
      note: { c: '1', a: 'phone', v: {} },
      tags: { c: 1, a: 7, v: {} },
      favorite: { c: 1, a: 'phone', v: null },
      composition: null
    } as unknown as NonNullable<ActiveHistoryEntry['revs']>;
    assert.deepEqual(revisionsOf(card({ revs })), { title: valid });
  });
});

describe('new revisions', () => {
  test('continue after every counter seen on a card or its conflicts', () => {
    observeCard(card({ revs: { title: rev(500, 'phone', { phone: 500 }) } }));
    const first = nextRevision(rev(500, 'phone', { phone: 500 }), 'laptop');
    assert.deepEqual(first, {
      c: 501,
      a: 'laptop',
      v: { phone: 500, laptop: 501 }
    });
    observeCard(
      card({
        conflicts: [
          {
            field: 'title',
            value: 'Other',
            rev: rev(900, 'tablet', { tablet: 900 })
          }
        ]
      })
    );
    assert.deepEqual(nextRevision(first, 'laptop'), {
      c: 901,
      a: 'laptop',
      v: { phone: 500, laptop: 901 }
    });
  });

  test('move a device past its own vector when that is ahead of the counter', () => {
    const ahead = nextRevision(rev(1, 'phone', { phone: 1_000_000 }), 'phone');
    assert.deepEqual(ahead, {
      c: 1_000_001,
      a: 'phone',
      v: { phone: 1_000_001 }
    });
  });
});

describe('choosing the surviving card', () => {
  test('keeps the first one when nothing differs', () => {
    const [x, y] = [card({ title: 'Same' }), card({ title: 'Same' })];
    const [winner, loser] = pickWinner(x, y, 'title');
    assert.equal(winner === x && loser === y, true);
  });

  test('a device that was never seen makes two revisions concurrent', () => {
    const x = rev(5, 'phone', { phone: 5 });
    const y = rev(9, 'laptop', { phone: 4, laptop: 1 });
    assert.equal(isConcurrent(x, y), true);
    assert.equal(compareRevisions(x, y), -4);
  });

  test('the later revision wins in both argument orders', () => {
    const older = card({
      title: 'Older',
      revs: { title: rev(1, 'phone', { phone: 1 }) }
    });
    const newer = card({
      title: 'Newer',
      revs: { title: rev(2, 'phone', { phone: 2 }) }
    });
    assert.deepEqual(pickWinner(older, newer, 'title'), [newer, older]);
    assert.deepEqual(pickWinner(newer, older, 'title'), [newer, older]);
  });

  test('unversioned cards resolve to the same winner on every device', () => {
    const alpha = card({ title: 'Alpha' });
    const beta = card({ title: 'Beta' });
    assert.deepEqual(pickWinner(alpha, beta, 'title'), [beta, alpha]);
    assert.deepEqual(pickWinner(beta, alpha, 'title'), [beta, alpha]);
  });

  test('lifecycle compares its three fields together', () => {
    const active = card({});
    const archived = card({
      state: 'archived',
      archivedAt: 5,
      archiveSource: 'auto'
    });
    const winner = pickWinner(active, archived, 'lifecycle')[0];
    assert.equal(pickWinner(archived, active, 'lifecycle')[0], winner);
    assert.equal(winner, active);
  });

  test('fingerprints ignore key order but keep list order', () => {
    assert.equal(
      fingerprint({ b: 1, a: { d: 2, c: 3 } }),
      '{"a":{"c":3,"d":2},"b":1}'
    );
    assert.notEqual(
      fingerprint({ tags: ['a', 'b'] }),
      fingerprint({ tags: ['b', 'a'] })
    );
  });
});
