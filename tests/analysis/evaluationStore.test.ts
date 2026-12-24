import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import type { SessionState } from '@/modules/analysis/session/controller';
import {
  clearEvaluations,
  evaluationBytes,
  EvaluationStore
} from '@/modules/analysis/session/evaluationStore';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';
import { nextTask } from '@tests/support/globals';

import '@tests/support/domEnvironment';

type Probe = SessionState & { depth: number };

const DATABASE = 'chessviewer-analysis';
let database: FakeIndexedDb;

function probe(
  depth: number,
  status: SessionState['status'] = 'complete'
): Probe {
  return { status, message: '', depth };
}

function store() {
  return new EvaluationStore<Probe>(
    'stockfish',
    (value) => (value && typeof value === 'object' ? (value as Probe) : null),
    (state) => state.depth > 0
  );
}

async function flushWrites() {
  for (let turn = 0; turn < 10; turn++) await nextTask();
}

function storedIds() {
  return (database.rows(DATABASE, 'evaluations') as Array<{ id: string }>).map(
    ({ id }) => id
  );
}

beforeEach(async () => {
  database ??= installFakeIndexedDb();
  database.deleteDatabase(DATABASE);
  sessionStorage.clear();
  await flushWrites();
});

describe('EvaluationStore', () => {
  test('saves finished results and restores them by position', async () => {
    const evaluations = store();
    evaluations.record('a', probe(18));
    evaluations.record('b', probe(0));
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:a']);
    assert.deepEqual([...(await store().load())], [['a', probe(18)]]);
  });

  test('keeps only the newest 80 results', async (t) => {
    t.mock.timers.enable({ apis: ['Date'] });
    const evaluations = store();
    for (let index = 0; index < 81; index++) {
      t.mock.timers.tick(1);
      evaluations.record(
        `p${String(index).padStart(2, '0')}`,
        probe(index + 1)
      );
      await flushWrites();
    }
    const ids = storedIds();
    assert.equal(ids.length, 80);
    assert.equal(ids.includes('stockfish:p00'), false);
    assert.equal(ids.includes('stockfish:p80'), true);
  });

  test('a running search is saved as interrupted when flushed', async () => {
    const evaluations = store();
    evaluations.record('a', probe(9, 'running'));
    evaluations.flush();
    await flushWrites();
    const restored = (await store().load()).get('a');
    assert.equal(restored?.status, 'stopped');
    assert.match(
      restored?.message ?? '',
      /^The previous search was interrupted\./
    );
    assert.deepEqual(
      JSON.parse(sessionStorage.getItem('cv_analysis_resume:stockfish')!).key,
      'a'
    );
  });

  test('a running search is saved every two seconds, a finished one at once', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const evaluations = store();
    const saved = async () => {
      await flushWrites();
      return (
        database.rows(DATABASE, 'evaluations') as Array<{ state: Probe }>
      ).map(({ state }) => [state.status, state.depth]);
    };
    await evaluations.load();
    evaluations.record('a', probe(9, 'running'));
    t.mock.timers.tick(1999);
    assert.deepEqual(await saved(), []);
    evaluations.record('a', probe(10, 'running'));
    t.mock.timers.tick(1);
    assert.deepEqual(await saved(), [['stopped', 10]]);
    evaluations.record('a', probe(11, 'running'));
    evaluations.record('a', probe(12));
    t.mock.timers.tick(2000);
    assert.deepEqual(await saved(), [['complete', 12]]);
    evaluations.record('a', probe(13, 'running'));
    evaluations.flush();
    evaluations.record('a', probe(14));
    evaluations.flush();
    assert.deepEqual(await saved(), [['complete', 14]]);
  });

  test('a flushed search is not written again and its timer is gone', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const evaluations = store();
    await evaluations.load();
    evaluations.record('a', probe(9, 'running'));
    t.mock.timers.tick(1000);
    evaluations.flush();
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:a']);
    await clearEvaluations();
    evaluations.record('b', probe(9, 'running'));
    t.mock.timers.tick(1999);
    await flushWrites();
    assert.deepEqual(storedIds(), []);
    t.mock.timers.tick(1);
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:b']);
  });

  test('lets another tab upgrade or delete the database at once', async () => {
    await store().load();
    assert.equal(database.version(DATABASE), 1);
    const request = indexedDB.deleteDatabase(DATABASE);
    let blocked = 0;
    request.onblocked = () => void blocked++;
    await flushWrites();
    assert.equal(blocked, 0);
  });

  test('a result that cannot be stored is dropped without breaking later saves', async () => {
    const evaluations = store();
    evaluations.record('bad', {
      ...probe(5),
      depth: 5,
      extra: () => 0
    } as Probe);
    await flushWrites();
    evaluations.record('good', probe(6));
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:good']);
  });

  test('reconnects after the browser closes the connection by itself', async () => {
    const evaluations = store();
    evaluations.record('a', probe(3));
    await flushWrites();
    database.dropConnections(DATABASE);
    evaluations.record('b', probe(4));
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:a', 'stockfish:b']);
  });

  test('reconnects after the database is replaced by another tab', async () => {
    const evaluations = store();
    evaluations.record('a', probe(3));
    await flushWrites();
    database.deleteDatabase(DATABASE);
    await flushWrites();
    evaluations.record('b', probe(4));
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:b']);
  });
});

describe('evaluation storage', () => {
  test('a newer database version is reported and the next open retries', async () => {
    database.seed(DATABASE, 5, { evaluations: { keyPath: 'id', rows: [] } });
    await assert.rejects(store().load(), /VersionError/);
    database.deleteDatabase(DATABASE);
    await flushWrites();
    assert.deepEqual([...(await store().load())], []);
  });

  test('counts stored bytes and clears results and resume entries', async () => {
    const evaluations = store();
    evaluations.record('a', probe(7));
    await flushWrites();
    assert.ok((await evaluationBytes()) > 0);
    sessionStorage.setItem('cv_analysis_resume:stockfish', '{}');
    sessionStorage.setItem('other', 'kept');
    await clearEvaluations();
    assert.equal(await evaluationBytes(), 0);
    assert.equal(sessionStorage.getItem('cv_analysis_resume:stockfish'), null);
    assert.equal(sessionStorage.getItem('other'), 'kept');
  });
});

describe('prefetched and resumed evaluations', () => {
  const RESUME = 'cv_analysis_resume:stockfish';

  test('a prefetched map is handed out exactly once', async () => {
    store().record('a', probe(12));
    await flushWrites();
    const evaluations = store();
    assert.equal(evaluations.takePrefetched(), undefined);
    await evaluations.prefetch();
    assert.deepEqual([...evaluations.takePrefetched()!], [['a', probe(12)]]);
    assert.equal(evaluations.takePrefetched(), undefined);
  });

  test('only a resume entry with a key and a restorable state is used', async () => {
    for (const saved of [
      'not json',
      '7',
      JSON.stringify({ key: 3, state: probe(4) }),
      JSON.stringify({ key: 'a', state: null })
    ]) {
      sessionStorage.setItem(RESUME, saved);
      assert.deepEqual([...(await store().load())], [], saved);
    }
    sessionStorage.setItem(
      RESUME,
      JSON.stringify({ key: 'b', state: probe(4) })
    );
    assert.deepEqual([...(await store().load())], [['b', probe(4)]]);
  });

  test('a session storage that refuses access never breaks saving', async (t) => {
    const evaluations = store();
    evaluations.record('a', probe(8, 'running'));
    const refuse = () => {
      throw new Error('denied');
    };
    t.mock.method(sessionStorage, 'setItem', refuse);
    t.mock.method(sessionStorage, 'getItem', refuse);
    t.mock.method(sessionStorage, 'key', refuse);
    evaluations.flush();
    await flushWrites();
    assert.deepEqual(storedIds(), ['stockfish:a']);
    assert.equal((await store().load()).get('a')?.status, 'stopped');
    await clearEvaluations();
    assert.deepEqual(storedIds(), []);
  });
});
