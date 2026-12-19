import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useDatabaseSearch } from '@/modules/editor/hooks/useDatabaseSearch';

import { FEN_A, hit, json, stubFetch } from '@tests/support/appDataFixtures';
import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { captureConsole, deferred, nextTask } from '@tests/support/globals';

describe('database search hook', () => {
  const FEN_NEXT = '7k/5K2/8/8/8/8/6Q1/8 w - - 0 1';
  const ok = (lichessFound: boolean, chessdbFound: boolean, tag: string) =>
    json({
      lichess: hit(lichessFound, `https://lichess.org/${tag}`),
      chessdb: hit(chessdbFound, `https://www.chessdb.cn/${tag}`)
    });
  const snapshot = (h: { current: ReturnType<typeof useDatabaseSearch> }) => ({
    lichess: [h.current.lichess.status, h.current.lichess.url],
    chessdb: [h.current.chessdb.status, h.current.chessdb.url]
  });

  test('providers start idle with their labels', () => {
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    assert.deepEqual(
      [h.current.lichess.label, h.current.chessdb.label],
      ['Lichess', 'ChessDB']
    );
    h.unmount();
  });

  test('searchAll marks both providers searching and then applies found and not-found', async () => {
    const gate = deferred<Response>();
    const calls = stubFetch(() => gate.promise);
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['searching', null],
      chessdb: ['searching', null]
    });
    await actAsync(async () => {
      gate.resolve(ok(true, false, 'a'));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['found', 'https://lichess.org/a'],
      chessdb: ['notfound', 'https://www.chessdb.cn/a']
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.body['fen'], FEN_A);
    h.unmount();
  });

  test('searching one provider leaves the other untouched', async () => {
    stubFetch(() => ok(true, true, 'one'));
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    await actAsync(async () => {
      h.current.chessdb.search();
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['found', 'https://www.chessdb.cn/one']
    });
    h.unmount();
  });

  test('a failed request marks the searched providers as error', async (t) => {
    captureConsole(t, 'error');
    stubFetch(() => json({ message: 'down' }, 500));
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    await actAsync(async () => {
      h.current.searchAll();
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['error', null],
      chessdb: ['error', null]
    });
    h.unmount();
  });

  test('blank, invalid and fairy positions never search', async () => {
    const calls = stubFetch(() => ok(true, true, 'x'));
    for (const fen of [
      '',
      '   ',
      'not a fen',
      'hello',
      '8/8/8/3k4/8/4K3/3C4/8 w - - 0 1'
    ]) {
      const h = renderHook((value: string) => useDatabaseSearch(value), fen);
      await actAsync(async () => {
        h.current.searchAll();
        h.current.lichess.search();
        await nextTask();
      });
      assert.deepEqual(
        snapshot(h),
        {
          lichess: ['idle', null],
          chessdb: ['idle', null]
        },
        fen
      );
      h.unmount();
    }
    assert.deepEqual(calls, []);
  });

  test('changing the position resets results and ignores a late answer for the old one', async () => {
    const gates = new Map<string, ReturnType<typeof deferred<Response>>>();
    stubFetch(({ body }) => {
      const gate = deferred<Response>();
      gates.set(String(body['fen']), gate);
      return gate.promise;
    });
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    h.rerender(FEN_NEXT);
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    await actAsync(async () => {
      gates.get(FEN_A)?.resolve(ok(true, true, 'stale'));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    h.unmount();
  });

  test('out-of-order answers: the new position keeps its own result when the old one lands last', async () => {
    const gates = new Map<string, ReturnType<typeof deferred<Response>>>();
    stubFetch(({ body }) => {
      const gate = deferred<Response>();
      gates.set(String(body['fen']), gate);
      return gate.promise;
    });
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    h.rerender(FEN_NEXT);
    actSync(() => {
      h.current.searchAll();
    });
    await actAsync(async () => {
      gates.get(FEN_NEXT)?.resolve(ok(false, true, 'new'));
      await nextTask();
    });
    await actAsync(async () => {
      gates.get(FEN_A)?.resolve(ok(true, false, 'old'));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['notfound', 'https://lichess.org/new'],
      chessdb: ['found', 'https://www.chessdb.cn/new']
    });
    h.unmount();
  });

  test('an old failure does not overwrite the state of the new position', async (t) => {
    captureConsole(t, 'error');
    const gates = new Map<string, ReturnType<typeof deferred<Response>>>();
    stubFetch(({ body }) => {
      const gate = deferred<Response>();
      gates.set(String(body['fen']), gate);
      return gate.promise;
    });
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    h.rerender(FEN_NEXT);
    await actAsync(async () => {
      gates.get(FEN_A)?.resolve(json({ message: 'down' }, 500));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    h.unmount();
  });

  test('the provider objects stay stable while nothing changes', () => {
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    const before = h.current;
    h.rerender(FEN_A);
    assert.equal(h.current, before);
    h.unmount();
  });
});
