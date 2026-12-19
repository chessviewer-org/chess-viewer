import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import { SEARCH_DEBOUNCE_MS } from '@/lib/engines/core/limits';
import type { Notify } from '@/lib/engines/core/types';
import { EvaluationStore } from '@/modules/analysis/session/evaluationStore';

import { actAsync, actSync } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';
import { nextTask } from '@tests/support/globals';

import {
  advance,
  BASE,
  done,
  fakeAdapter,
  fakeTimers,
  IDLE,
  LOADING,
  mountSession,
  type Probe,
  running
} from './engineSessionSetup';

describe('useEngineSession', () => {
  test('prepares once, marks loading and starts only after the debounce', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    assert.deepEqual(hook.current, LOADING);
    assert.deepEqual(adapter.calls, ['pause', 'prepare']);
    advance(t, SEARCH_DEBOUNCE_MS - 1);
    assert.deepEqual(adapter.requests, []);
    advance(t, 1);
    assert.deepEqual(adapter.requests, ['e4']);
    assert.deepEqual(adapter.calls, ['pause', 'prepare', 'start']);
    hook.unmount();
  });

  test('published states reach the caller and a completed result stops further updates', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS);
    actSync(() => adapter.emit(running('a')));
    assert.deepEqual(hook.current, running('a'));
    actSync(() => adapter.emit(done('b')));
    assert.deepEqual(hook.current, done('b'));
    actSync(() => adapter.emit(running('late')));
    assert.deepEqual(hook.current, done('b'));
    hook.unmount();
  });

  test('changing the request before the debounce elapses starts only the new request', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS - 20);
    hook.rerender({ ...BASE, request: 'd4' });
    advance(t, SEARCH_DEBOUNCE_MS - 1);
    assert.deepEqual(adapter.requests, []);
    advance(t, 1);
    assert.deepEqual(adapter.requests, ['d4']);
    hook.unmount();
  });

  test('a result arriving after the search was suspended is ignored', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS);
    actSync(() => adapter.emit(running('depth-1')));
    hook.rerender({ ...BASE, enabled: false });
    const suspended = hook.current;
    assert.deepEqual(suspended, {
      status: 'stopped',
      message: '',
      value: 'depth-1'
    });
    actSync(() => adapter.emit(done('stale')));
    assert.deepEqual(hook.current, suspended);
    hook.unmount();
  });

  test('pausing keeps the partial result as stopped and resuming searches again', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS);
    actSync(() => adapter.emit(running('partial')));
    hook.rerender({ ...BASE, active: false });
    assert.deepEqual(hook.current, {
      status: 'stopped',
      message: '',
      value: 'partial'
    });
    advance(t, SEARCH_DEBOUNCE_MS * 3);
    assert.deepEqual(adapter.requests, ['e4']);
    hook.rerender({ ...BASE, active: true });
    assert.deepEqual(hook.current, {
      status: 'loading',
      message: '',
      value: 'partial'
    });
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(adapter.requests, ['e4', 'e4']);
    hook.unmount();
  });

  test('a never-started position stays idle while analysis is disabled', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter, { ...BASE, enabled: false });
    assert.deepEqual(hook.current, IDLE);
    advance(t, SEARCH_DEBOUNCE_MS * 3);
    assert.deepEqual(adapter.requests, []);
    hook.unmount();
  });

  test('returning to a completed position restores it without starting the engine again', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS);
    actSync(() => adapter.emit(done('e4-result')));
    hook.rerender({ ...BASE, request: 'd4' });
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(adapter.requests, ['e4', 'd4']);
    actSync(() => adapter.emit(done('d4-result')));
    hook.rerender(BASE);
    assert.deepEqual(hook.current, done('e4-result'));
    advance(t, SEARCH_DEBOUNCE_MS * 3);
    assert.deepEqual(adapter.requests, ['e4', 'd4']);
    hook.unmount();
  });

  test('a new retry token discards the completed result and searches again', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS);
    actSync(() => adapter.emit(done('first')));
    hook.rerender({ ...BASE, retry: 1 });
    assert.deepEqual(hook.current, LOADING);
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(adapter.requests, ['e4', 'e4']);
    hook.unmount();
  });

  test('a start failure becomes an error state and is notified once per distinct message', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    adapter.failWith(new Error('Bad FEN'));
    const notified: Array<[string, string]> = [];
    const onNotify: Notify = (message, type) => notified.push([message, type]);
    const hook = mountSession(adapter, { ...BASE, onNotify });
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(hook.current, {
      status: 'error',
      message: 'Bad FEN',
      value: ''
    });
    assert.deepEqual(notified, [['Bad FEN', 'error']]);
    hook.rerender({ ...BASE, request: 'd4', onNotify });
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(notified, [['Bad FEN', 'error']]);
    adapter.failWith('not an Error');
    hook.rerender({ ...BASE, request: 'c4', onNotify });
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(hook.current, {
      status: 'error',
      message: 'This position cannot be analyzed.',
      value: ''
    });
    assert.deepEqual(notified, [
      ['Bad FEN', 'error'],
      ['This position cannot be analyzed.', 'error']
    ]);
    hook.unmount();
  });

  test('a successful start clears the remembered error so the same failure notifies again', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const notified: string[] = [];
    const onNotify: Notify = (message) => notified.push(message);
    adapter.failWith(new Error('Bad FEN'));
    const hook = mountSession(adapter, { ...BASE, onNotify });
    advance(t, SEARCH_DEBOUNCE_MS);
    adapter.failWith(null);
    hook.rerender({ ...BASE, request: 'd4', onNotify });
    advance(t, SEARCH_DEBOUNCE_MS);
    adapter.failWith(new Error('Bad FEN'));
    hook.rerender({ ...BASE, request: 'c4', onNotify });
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(notified, ['Bad FEN', 'Bad FEN']);
    hook.unmount();
  });

  test('unmounting destroys the adapter, cancels the pending start and ignores late results', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS - 1);
    hook.unmount();
    assert.deepEqual(adapter.calls, ['pause', 'prepare', 'pause', 'destroy']);
    advance(t, SEARCH_DEBOUNCE_MS * 5);
    assert.deepEqual(adapter.requests, []);
    assert.doesNotThrow(() => adapter.emit(done('late')));
  });

  test('unmounting a started search pauses the engine before destroying it', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    advance(t, SEARCH_DEBOUNCE_MS);
    hook.unmount();
    assert.deepEqual(adapter.calls, [
      'pause',
      'prepare',
      'start',
      'pause',
      'destroy'
    ]);
  });
});

describe('useEngineSession persistence', () => {
  function storeFor(t: TestContext, saved: Map<string, Probe>) {
    const store = new EvaluationStore<Probe>(
      'test',
      () => null,
      () => true
    );
    const load = t.mock.method(store, 'load', () => Promise.resolve(saved));
    const record = t.mock.method(store, 'record', () => {});
    const flush = t.mock.method(store, 'flush', () => {});
    return { store, load, record, flush };
  }

  const key = JSON.stringify('e4');

  test('waits for the stored evaluations before starting and restores a saved result', async (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const { store, load } = storeFor(t, new Map([[key, done('saved')]]));
    const hook = mountSession(adapter, { ...BASE, store });
    assert.deepEqual(hook.current, IDLE);
    assert.equal(load.mock.callCount(), 1);
    advance(t, SEARCH_DEBOUNCE_MS * 2);
    assert.deepEqual(adapter.requests, []);
    await actAsync(nextTask);
    assert.deepEqual(hook.current, done('saved'));
    advance(t, SEARCH_DEBOUNCE_MS * 2);
    assert.deepEqual(adapter.requests, []);
    hook.unmount();
  });

  test('starts the engine when nothing is stored for the position', async (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const { store } = storeFor(t, new Map());
    const hook = mountSession(adapter, { ...BASE, store });
    await actAsync(nextTask);
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(adapter.requests, ['e4']);
    hook.unmount();
  });

  test('a failing storage load still lets the search start', async (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const { store } = storeFor(t, new Map());
    t.mock.method(store, 'load', () => Promise.reject(new Error('blocked')));
    const hook = mountSession(adapter, { ...BASE, store });
    await actAsync(nextTask);
    advance(t, SEARCH_DEBOUNCE_MS);
    assert.deepEqual(adapter.requests, ['e4']);
    hook.unmount();
  });

  test('prefetched evaluations are used immediately without loading', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const { store, load } = storeFor(t, new Map());
    t.mock.method(
      store,
      'takePrefetched',
      () => new Map([[key, done('warm')]])
    );
    const hook = mountSession(adapter, { ...BASE, store });
    assert.deepEqual(hook.current, done('warm'));
    assert.equal(load.mock.callCount(), 0);
    advance(t, SEARCH_DEBOUNCE_MS * 2);
    assert.deepEqual(adapter.requests, []);
    hook.unmount();
  });

  test('records published states under the selected position key', async (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const { store, record } = storeFor(t, new Map());
    const hook = mountSession(adapter, { ...BASE, store });
    await actAsync(nextTask);
    advance(t, SEARCH_DEBOUNCE_MS);
    actSync(() => adapter.emit(done('x')));
    assert.deepEqual(
      record.mock.calls.map((call) => call.arguments),
      [[key, done('x')]]
    );
    hook.unmount();
  });

  test('flushes on pagehide and on unmount, then stops listening', async (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const { store, flush } = storeFor(t, new Map());
    const hook = mountSession(adapter, { ...BASE, store });
    await actAsync(nextTask);
    win.dispatchEvent(new Event('pagehide'));
    assert.equal(flush.mock.callCount(), 1);
    hook.unmount();
    assert.equal(flush.mock.callCount(), 2);
    win.dispatchEvent(new Event('pagehide'));
    assert.equal(flush.mock.callCount(), 2);
  });
});
