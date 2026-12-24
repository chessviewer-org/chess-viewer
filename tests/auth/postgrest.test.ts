import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import { FetchClient } from '@/modules/auth/core/FetchClient';
import { PostgrestQueryBuilder } from '@/modules/auth/core/postgrest';

interface Sent {
  method: string | undefined;
  path: string;
  prefer: string | undefined;
  body: unknown;
}

let sent: Sent[] = [];
let answer: () => Response;

const table = () =>
  new PostgrestQueryBuilder(new FetchClient('https://db.test', 'key'), 'cards');
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, statusText: 'text' });

describe('table queries', () => {
  beforeEach(() => {
    sent = [];
    answer = () => json([{ id: 1 }, { id: 2 }]);
    mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
      const headers = new Headers(init.headers);
      const { pathname, search } = new URL(url);
      sent.push({
        method: init.method,
        path: decodeURIComponent(pathname + search),
        prefer: headers.get('Prefer') ?? undefined,
        body: init.body ? JSON.parse(String(init.body)) : undefined
      });
      return answer();
    });
  });
  afterEach(() => mock.restoreAll());

  test('a list asks for the columns, filters, order and limit', async () => {
    const result = await table()
      .select('id,fen')
      .eq('user_id', 'u1')
      .order('id')
      .order('seq', { ascending: false })
      .limit(5)
      .returns<Array<{ id: number }>>();
    assert.deepEqual(result, {
      data: [{ id: 1 }, { id: 2 }],
      error: null,
      status: 200
    });
    assert.deepEqual(sent, [
      {
        method: 'GET',
        path: '/rest/v1/cards?select=id,fen&user_id=eq.u1&order=id.asc.nullslast&order=seq.desc.nullslast&limit=5',
        prefer: undefined,
        body: undefined
      }
    ]);
  });

  test('a single row asks for one, unless a limit is set', async () => {
    const one = await table().select().maybeSingle();
    assert.deepEqual(one, {
      data: { id: 1 },
      error: null,
      status: 200,
      statusText: 'text'
    });
    await table().select().limit(2).maybeSingle();
    assert.deepEqual(
      sent.map(({ path }) => path),
      ['/rest/v1/cards?select=*&limit=1', '/rest/v1/cards?select=*&limit=2']
    );
  });

  test('no row, an empty row and a failure are told apart', async () => {
    answer = () => json([]);
    assert.equal((await table().select().maybeSingle()).data, null);
    answer = () => json({ id: 1 });
    assert.equal((await table().select().maybeSingle()).data, null);
    answer = () => json({ message: 'denied', code: '42501' }, 403);
    const failed = await table().select().maybeSingle();
    assert.deepEqual(
      [failed.data, failed.error?.message, failed.status, failed.statusText],
      [null, 'denied', 403, 'text']
    );
  });

  test('rows are merged on the named columns or removed', async () => {
    await table().upsert({ id: 1 }, { onConflict: 'user_id,key' });
    await table().upsert([{ id: 1 }]);
    await table().delete().eq('id', 1);
    await table().upsert({ id: 1 }).maybeSingle();
    const merge = 'resolution=merge-duplicates';
    assert.deepEqual(sent, [
      {
        method: 'POST',
        path: '/rest/v1/cards?on_conflict=user_id,key',
        prefer: merge,
        body: { id: 1 }
      },
      {
        method: 'POST',
        path: '/rest/v1/cards',
        prefer: merge,
        body: [{ id: 1 }]
      },
      {
        method: 'DELETE',
        path: '/rest/v1/cards?id=eq.1',
        prefer: 'return=representation',
        body: undefined
      },
      {
        method: 'POST',
        path: '/rest/v1/cards',
        prefer: merge,
        body: { id: 1 }
      }
    ]);
  });
});
