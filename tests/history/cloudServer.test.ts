import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { supabaseServer } from '@/modules/history/sync/cloudSyncServer';

import {
  callsTo,
  onSupabase,
  resetSupabase
} from '@tests/support/fakeSupabase';

const PUSH = '/rest/v1/rpc/push_history_cards';
const PULL = '/rest/v1/rpc/pull_history_cards';

const card: ActiveHistoryEntry = {
  id: 7,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: 10,
  lastActiveAt: 20,
  source: 'manual',
  isFavorite: true
};

const failure = () => ({
  status: 500,
  body: { message: 'database down', code: 'XX000' }
});

describe('cloud history server', () => {
  beforeEach(resetSupabase);

  test('push sends the cards and maps each returned row', async () => {
    onSupabase('POST', PUSH, () => ({
      body: [
        { out_id: '7', out_status: 'ok', out_version: '3', out_card: null },
        {
          out_id: 8,
          out_status: 'too-large',
          out_version: 0,
          out_card: null
        },
        {
          out_id: 9,
          out_status: 'conflict',
          out_version: 5,
          out_card: { ...card, id: 9, injected: 'x' }
        },
        { out_id: 10, out_status: 'surprise', out_version: 1, out_card: {} }
      ]
    }));
    const items = [{ id: 7, base: 2, card }];
    assert.deepEqual(await supabaseServer.push(items), [
      { id: 7, status: 'ok', version: 3, card: null },
      { id: 8, status: 'too-large', version: 0, card: null },
      { id: 9, status: 'conflict', version: 5, card: { ...card, id: 9 } },
      { id: 10, status: 'conflict', version: 1, card: null }
    ]);
    assert.deepEqual(
      callsTo('POST', PUSH).map((call) => call.body),
      [{ p_cards: items }]
    );
  });

  test('pull asks from the cursor and drops unreadable cards', async () => {
    onSupabase('POST', PULL, () => ({
      body: [
        { out_version: '4', out_seq: '11', out_card: card },
        { out_version: 1, out_seq: 12, out_card: { id: 1, fen: 'garbage' } }
      ]
    }));
    assert.deepEqual(await supabaseServer.pull(10, 50), [
      { card, version: 4, seq: 11 },
      { card: null, version: 1, seq: 12 }
    ]);
    assert.deepEqual(
      callsTo('POST', PULL).map((call) => call.body),
      [{ p_since: 10, p_limit: 50 }]
    );
  });

  test('an empty reply is an empty list', async () => {
    onSupabase('POST', PUSH, () => ({ body: null }));
    onSupabase('POST', PULL, () => ({ body: null }));
    assert.deepEqual(await supabaseServer.push([]), []);
    assert.deepEqual(await supabaseServer.pull(0, 1), []);
  });

  test('database errors reach the sync engine', async () => {
    onSupabase('POST', PUSH, failure);
    onSupabase('POST', PULL, failure);
    await assert.rejects(supabaseServer.push([]), { code: 'XX000' });
    await assert.rejects(supabaseServer.pull(0, 1), { code: 'XX000' });
  });
});
