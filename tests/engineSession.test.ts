import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { usePopeyeMoves } from '@/components/interactions/Analysis/hooks/usePopeyeMoves';
import { useStartError } from '@/components/interactions/Analysis/hooks/useStartError';
import { useMovePreview } from '@/components/interactions/Analysis/preview/hooks/useMovePreview';
import type {
  EngineAdapter,
  SessionState
} from '@/components/interactions/Analysis/session/controller';
import {
  engineStatus,
  popeyeStatus
} from '@/components/interactions/Analysis/session/engineStatus';
import { EvaluationStore } from '@/components/interactions/Analysis/session/evaluationStore';
import { useElapsedTime } from '@/components/interactions/Analysis/session/hooks/useElapsedTime';
import { useEngineControls } from '@/components/interactions/Analysis/session/hooks/useEngineControls';
import { useEngineSession } from '@/components/interactions/Analysis/session/hooks/useEngineSession';
import { safeLineArrows } from '@/components/interactions/Analysis/session/safeArrows';
import type { AnalysisTree } from '@/components/interactions/Analysis/tree/model';
import {
  appendAnalysisPosition,
  createAnalysisTree
} from '@/components/interactions/Analysis/tree/operations';
import { useMenuDismiss } from '@/components/interactions/Analysis/tree/view/hooks/useMenuDismiss';
import { useMoveMenuPosition } from '@/components/interactions/Analysis/tree/view/hooks/useMoveMenuPosition';
import { useRevealActiveMove } from '@/components/interactions/Analysis/tree/view/hooks/useRevealActiveMove';
import {
  focusFirst,
  menuItems,
  moveFocus
} from '@/components/interactions/Analysis/tree/view/menuNavigation';
import { SEARCH_DEBOUNCE_MS } from '@/engines/core/limits';
import type { PreviewMove, SolutionLine } from '@/engines/core/types';
import type { Notify } from '@/engines/core/types';
import { PopeyeMoveResolver } from '@/engines/popeye/moves';
import type { PopeyeMove } from '@/engines/popeye/output';
import { useTreeNavigation } from '@/shared/hooks/useTreeNavigation';
import type { ChessBoard } from '@/shared/types';
import {
  parseFEN,
  positionContext,
  serializePosition
} from '@/shared/utils/fenParser';

import { actAsync, actSync, renderHook } from './support/dom';
import { storage, win } from './support/engineSessionEnv';
import {
  deferred,
  nextTask,
  restoreStubs,
  stubGlobal,
  stubProperty
} from './support/globals';

afterEach(() => {
  restoreStubs();
  storage.clear();
});

const fakeTimers = (t: TestContext) =>
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });

const advance = (t: TestContext, ms: number) =>
  actSync(() => t.mock.timers.tick(ms));

interface Probe extends SessionState {
  value: string;
}

const IDLE: Probe = { status: 'idle', message: '', value: '' };
const LOADING: Probe = { status: 'loading', message: '', value: '' };
const keepIncoming = (_previous: Probe, incoming: Probe) => incoming;
const done = (value: string): Probe => ({
  status: 'complete',
  message: '',
  value
});
const running = (value: string): Probe => ({
  status: 'running',
  message: '',
  value
});

function fakeAdapter() {
  const calls: string[] = [];
  const requests: string[] = [];
  let publish: (state: Probe) => void = () => {
    throw new Error('adapter not created');
  };
  let failure: Error | string | null = null;
  const adapter: EngineAdapter<string> = {
    start: (request) => {
      calls.push('start');
      requests.push(request);
      if (failure !== null) throw failure;
    },
    pause: () => calls.push('pause'),
    destroy: () => calls.push('destroy'),
    prepare: () => calls.push('prepare')
  };
  return {
    calls,
    requests,
    create: (emit: (state: Probe) => void) => {
      publish = emit;
      return adapter;
    },
    emit: (state: Probe) => publish(state),
    failWith: (error: Error | string | null) => {
      failure = error;
    }
  };
}

interface SessionProps {
  request: string;
  active: boolean;
  enabled: boolean;
  retry: number;
  store?: EvaluationStore<Probe>;
  onNotify?: Notify;
}

const BASE: SessionProps = {
  request: 'e4',
  active: true,
  enabled: true,
  retry: 0
};

function mountSession(
  adapter: ReturnType<typeof fakeAdapter>,
  props: SessionProps = BASE
) {
  return renderHook(
    (p: SessionProps) =>
      useEngineSession<string, Probe>({
        ...p,
        initial: IDLE,
        retain: keepIncoming,
        create: adapter.create
      }),
    props
  );
}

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

describe('useElapsedTime', () => {
  interface Props {
    running: boolean;
    base: number;
  }
  const mount = (props: Props) =>
    renderHook((p: Props) => useElapsedTime(p.running, p.base), props);

  function clock(t: TestContext) {
    fakeTimers(t);
    const now = { value: 1000 };
    stubGlobal('performance', { now: () => now.value });
    return now;
  }

  test('reports the base time while idle', () => {
    const hook = mount({ running: false, base: 250 });
    assert.equal(hook.current, 250);
    hook.unmount();
  });

  test('ticks every 100 ms from the base time while running', (t) => {
    const now = clock(t);
    const hook = mount({ running: true, base: 500 });
    assert.equal(hook.current, 0);
    now.value += 100;
    actSync(() => t.mock.timers.tick(100));
    assert.equal(hook.current, 600);
    now.value += 250;
    actSync(() => t.mock.timers.tick(200));
    assert.equal(hook.current, 850);
    hook.unmount();
  });

  test('does not tick before 100 ms have passed', (t) => {
    const now = clock(t);
    const hook = mount({ running: true, base: 0 });
    now.value += 99;
    actSync(() => t.mock.timers.tick(99));
    assert.equal(hook.current, 0);
    hook.unmount();
  });

  test('stopping freezes at the new base and clears the interval', (t) => {
    const now = clock(t);
    const hook = mount({ running: true, base: 0 });
    now.value += 300;
    actSync(() => t.mock.timers.tick(300));
    assert.equal(hook.current, 300);
    hook.rerender({ running: false, base: 1234 });
    assert.equal(hook.current, 1234);
    const renders = hook.renders;
    now.value += 1000;
    actSync(() => t.mock.timers.tick(1000));
    assert.equal(hook.current, 1234);
    assert.equal(hook.renders, renders);
    hook.unmount();
  });

  test('a restart counts from zero again and unmount clears the interval', (t) => {
    const now = clock(t);
    const hook = mount({ running: true, base: 0 });
    now.value += 500;
    actSync(() => t.mock.timers.tick(100));
    assert.equal(hook.current, 500);
    hook.rerender({ running: false, base: 0 });
    assert.equal(hook.current, 0);
    hook.rerender({ running: true, base: 0 });
    now.value += 100;
    actSync(() => t.mock.timers.tick(100));
    assert.equal(hook.current, 100);
    hook.unmount();
    const renders = hook.renders;
    now.value += 100;
    advance(t, 100);
    assert.equal(hook.renders, renders);
  });
});

describe('engine status labels', () => {
  const state = (patch: Partial<Parameters<typeof engineStatus>[0]>) => ({
    status: 'idle',
    download: 0,
    elapsedMs: 0,
    ...patch
  });

  test('loading shows download progress only strictly between 0 and 1', () => {
    assert.equal(
      engineStatus(state({ status: 'loading', download: 0.456 }), 0, true),
      'Downloading engine · 46%'
    );
    assert.equal(
      engineStatus(state({ status: 'loading', download: 0 }), 0, true),
      'Loading…'
    );
    assert.equal(
      engineStatus(state({ status: 'loading', download: 1 }), 0, true),
      'Loading…'
    );
  });

  test('running shows the depth or a generic label with the live elapsed time', () => {
    assert.equal(
      engineStatus(state({ status: 'running', depth: 18 }), 2340, true),
      'Depth 18 · 2.3 s'
    );
    assert.equal(
      engineStatus(state({ status: 'running' }), 0, true),
      'Searching · 0.0 s'
    );
    assert.equal(
      engineStatus(state({ status: 'running', depth: 0 }), 50, true),
      'Searching · 0.1 s'
    );
  });

  test('complete shows game over, or depth with the final elapsed time', () => {
    assert.equal(
      engineStatus(
        state({ status: 'complete', message: 'Checkmate', elapsedMs: 900 }),
        5000,
        true
      ),
      'Game over'
    );
    assert.equal(
      engineStatus(
        state({ status: 'complete', depth: 22, elapsedMs: 1500 }),
        9999,
        true
      ),
      'Depth 22 · 1.5 s'
    );
  });

  test('error and idle states', () => {
    assert.equal(
      engineStatus(state({ status: 'error' }), 0, true),
      'Check position'
    );
    assert.equal(engineStatus(state({ status: 'idle' }), 0, true), 'Ready');
    assert.equal(engineStatus(state({ status: 'idle' }), 0, false), 'Paused');
    assert.equal(
      engineStatus(state({ status: 'stopped' }), 0, false),
      'Paused'
    );
  });

  test('popeye labels pluralise the solution count', () => {
    const popeye = (status: string) => ({ status, elapsedMs: 1250 });
    assert.equal(popeyeStatus(popeye('loading'), 0, 0, true), 'Loading…');
    assert.equal(
      popeyeStatus(popeye('running'), 0, 3400, true),
      'Searching · 3.4 s'
    );
    assert.equal(
      popeyeStatus(popeye('complete'), 0, 0, true),
      '0 solutions · 1.3 s'
    );
    assert.equal(
      popeyeStatus(popeye('complete'), 1, 0, true),
      '1 solution · 1.3 s'
    );
    assert.equal(
      popeyeStatus(popeye('complete'), 2, 0, true),
      '2 solutions · 1.3 s'
    );
    assert.equal(popeyeStatus(popeye('error'), 0, 0, true), 'Check problem');
    assert.equal(
      popeyeStatus(popeye('timeout'), 0, 0, true),
      'Time limit reached'
    );
    assert.equal(popeyeStatus(popeye('idle'), 0, 0, true), 'Ready');
    assert.equal(popeyeStatus(popeye('idle'), 0, 0, false), 'Paused');
  });
});

describe('safeLineArrows', () => {
  test('draws an arrow for the first move of each line', () => {
    const afterE4 = parseFEN(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'
    );
    assert.deepEqual(safeLineArrows(STARTING_FEN, [afterE4], 'threat'), [
      { from: [6, 4], to: [4, 4], rank: 0, tone: 'threat' }
    ]);
  });

  test('returns no arrows for an unparseable position instead of throwing', () => {
    assert.deepEqual(safeLineArrows('not a fen', [parseFEN(STARTING_FEN)]), []);
  });
});

describe('useStartError', () => {
  test('keeps one stable controller and always calls the latest notifier', () => {
    const first: string[] = [];
    const second: string[] = [];
    const hook = renderHook(
      (p: { notify: Notify }) => useStartError(p.notify),
      { notify: (message) => first.push(message) }
    );
    const controller = hook.current;
    hook.rerender({ notify: (message) => second.push(message) });
    assert.equal(hook.current, controller);
    assert.equal(controller.fail(new Error('boom')), 'boom');
    assert.deepEqual(first, []);
    assert.deepEqual(second, ['boom']);
    hook.unmount();
  });

  test('returns the message but stays silent without a notifier', () => {
    const hook = renderHook(() => useStartError(undefined));
    assert.equal(hook.current.fail(42), 'This position cannot be analyzed.');
    hook.unmount();
  });
});

describe('useEngineControls', () => {
  const keys = { settings: 'engine:settings', enabled: 'engine:enabled' };
  const defaults = { lines: 3, depth: 10 };
  const normalize = (saved: typeof defaults) => ({
    ...saved,
    lines: Math.min(saved.lines, 5)
  });
  const mount = () =>
    renderHook(() => useEngineControls(keys, defaults, normalize));

  test('starts from the defaults, normalised, with analysis enabled', () => {
    const hook = mount();
    assert.deepEqual(hook.current.settings, { lines: 3, depth: 10 });
    assert.equal(hook.current.enabled, true);
    assert.equal(hook.current.restart, 0);
    hook.unmount();
  });

  test('normalises hostile stored settings', () => {
    storage.setItem(keys.settings, '{"lines":99,"depth":4}');
    const hook = mount();
    assert.deepEqual(hook.current.settings, { lines: 5, depth: 4 });
    hook.unmount();
  });

  test('change updates one setting and keeps the rest', () => {
    const hook = mount();
    actSync(() => hook.current.change('depth', 20));
    assert.deepEqual(hook.current.settings, { lines: 3, depth: 20 });
    actSync(() => hook.current.change('lines', 9));
    assert.deepEqual(hook.current.settings, { lines: 5, depth: 20 });
    hook.unmount();
  });

  test('retry re-enables analysis and bumps the restart token each time', () => {
    const hook = mount();
    actSync(() => hook.current.setEnabled(false));
    assert.equal(hook.current.enabled, false);
    actSync(() => hook.current.retry());
    assert.equal(hook.current.enabled, true);
    assert.equal(hook.current.restart, 1);
    actSync(() => hook.current.retry());
    assert.equal(hook.current.restart, 2);
    hook.unmount();
  });
});

class FakeNode extends EventTarget {}
class FakeElement extends FakeNode {}

interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
}

const rect = (left: number, top: number, width = 40, height = 20): Rect => ({
  left,
  top,
  width,
  right: left + width,
  bottom: top + height
});

function trackListeners(t: TestContext, target: EventTarget) {
  const live = new Map<string, number>();
  const bump = (type: string, fn: unknown, capture: unknown, by: number) => {
    const id = `${type}:${String(fn)}:${capture === true}`;
    live.set(id, (live.get(id) ?? 0) + by);
  };
  const add = target.addEventListener.bind(target);
  const remove = target.removeEventListener.bind(target);
  t.mock.method(
    target,
    'addEventListener',
    (...args: Parameters<typeof add>) => {
      bump(args[0], args[1], args[2], 1);
      add(...args);
    }
  );
  t.mock.method(
    target,
    'removeEventListener',
    (...args: Parameters<typeof remove>) => {
      bump(args[0], args[1], args[2], -1);
      remove(...args);
    }
  );
  return () => [...live.values()].reduce((sum, count) => sum + count, 0);
}

function emitterDocument(extra: object = {}) {
  const handlers = new Map<string, Set<(event: unknown) => void>>();
  return Object.assign(
    {
      activeElement: null as unknown,
      addEventListener: (type: string, fn: (event: unknown) => void) => {
        handlers.set(type, (handlers.get(type) ?? new Set()).add(fn));
      },
      removeEventListener: (type: string, fn: (event: unknown) => void) => {
        handlers.get(type)?.delete(fn);
      },
      emit: (type: string, event: unknown) => {
        for (const fn of [...(handlers.get(type) ?? [])]) fn(event);
      },
      count: (type: string) => handlers.get(type)?.size ?? 0
    },
    extra
  );
}

function eventAt(type: string, target: unknown): Event {
  const event = new Event(type);
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

const AFTER_E4_FEN =
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_D4_FEN =
  'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1';

describe('menuNavigation', () => {
  function menuWith(count: number, disabledOwner = false) {
    const doc = emitterDocument();
    stubGlobal('document', doc);
    const menu = { querySelectorAll: (_selector: string): unknown[] => items };
    const submenu = {};
    const items = Array.from({ length: count }, (_, index) => ({
      index,
      closest: (selector: string) => {
        if (selector !== '[role="menu"]') throw new Error(selector);
        return disabledOwner && index === 1 ? submenu : menu;
      },
      focus() {
        doc.activeElement = this;
      }
    }));
    return { menu: menu as unknown as HTMLElement, items, doc };
  }

  test('lists enabled menuitems and skips items owned by a nested menu', () => {
    const { menu, items } = menuWith(3, true);
    assert.deepEqual(menuItems(menu), [items[0], items[2]]);
  });

  test('queries only enabled menuitem roles', () => {
    const selectors: string[] = [];
    const menu = {
      querySelectorAll: (selector: string) => {
        selectors.push(selector);
        return [];
      }
    } as unknown as HTMLElement;
    menuItems(menu);
    assert.deepEqual(selectors, ['[role^="menuitem"]:not(:disabled)']);
  });

  test('focusFirst focuses the first item and tolerates an empty menu', () => {
    const { menu, items, doc } = menuWith(3);
    focusFirst(menu);
    assert.equal(doc.activeElement, items[0]);
    const empty = menuWith(0);
    assert.doesNotThrow(() => focusFirst(empty.menu));
    assert.equal(empty.doc.activeElement, null);
  });

  test('ArrowDown and ArrowUp wrap around the ends', () => {
    const { menu, items, doc } = menuWith(3);
    doc.activeElement = items[2];
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[0]);
    assert.equal(moveFocus(menu, 'ArrowUp'), true);
    assert.equal(doc.activeElement, items[2]);
    assert.equal(moveFocus(menu, 'ArrowUp'), true);
    assert.equal(doc.activeElement, items[1]);
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[2]);
  });

  test('a single item wraps onto itself', () => {
    const { menu, items, doc } = menuWith(1);
    doc.activeElement = items[0];
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[0]);
    assert.equal(moveFocus(menu, 'ArrowUp'), true);
    assert.equal(doc.activeElement, items[0]);
  });

  test('Home and End jump to the first and last item', () => {
    const { menu, items, doc } = menuWith(4);
    doc.activeElement = items[1];
    assert.equal(moveFocus(menu, 'End'), true);
    assert.equal(doc.activeElement, items[3]);
    assert.equal(moveFocus(menu, 'Home'), true);
    assert.equal(doc.activeElement, items[0]);
  });

  test('ArrowDown from outside the menu focuses the first item', () => {
    const { menu, items, doc } = menuWith(3);
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[0]);
  });

  test('other keys are not handled and an empty menu reports no handling', () => {
    const { menu, items, doc } = menuWith(3);
    doc.activeElement = items[1];
    for (const key of ['Enter', 'a', 'ArrowLeft', 'Tab', ''])
      assert.equal(moveFocus(menu, key), false);
    assert.equal(doc.activeElement, items[1]);
    assert.equal(moveFocus(menuWith(0).menu, 'ArrowDown'), false);
  });
});

describe('useMenuDismiss', () => {
  function setup(t: TestContext) {
    const doc = emitterDocument();
    stubGlobal('document', doc);
    const inside = {};
    const onTrigger = {};
    const outside = {};
    const menu = { contains: (node: unknown) => node === inside };
    const trigger = {
      contains: (node: unknown) => node === onTrigger
    } as unknown as HTMLElement;
    const closed: number[] = [];
    const onClose = () => closed.push(closed.length);
    const windowListeners = trackListeners(t, win);
    return {
      doc,
      inside,
      onTrigger,
      outside,
      menu,
      trigger,
      closed,
      onClose,
      windowListeners
    };
  }

  test('closes on a pointerdown outside both the menu and its trigger', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    s.doc.emit('pointerdown', { target: s.outside });
    assert.equal(s.closed.length, 1);
    hook.unmount();
  });

  test('stays open for pointerdown inside the menu or on the trigger', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    s.doc.emit('pointerdown', { target: s.inside });
    s.doc.emit('pointerdown', { target: s.onTrigger });
    assert.equal(s.closed.length, 0);
    hook.unmount();
  });

  test('closes on a pointerdown when the menu is not mounted yet', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss({ current: null }, s.trigger, s.onClose)
    );
    s.doc.emit('pointerdown', { target: s.outside });
    s.doc.emit('pointerdown', { target: s.onTrigger });
    assert.equal(s.closed.length, 1);
    hook.unmount();
  });

  test('closes when the window is resized', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    win.dispatchEvent(new Event('resize'));
    assert.equal(s.closed.length, 1);
    hook.unmount();
  });

  test('removes every listener on unmount', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    assert.equal(s.doc.count('pointerdown'), 1);
    hook.unmount();
    assert.equal(s.doc.count('pointerdown'), 0);
    assert.equal(s.windowListeners(), 0);
    win.dispatchEvent(new Event('resize'));
    s.doc.emit('pointerdown', { target: s.outside });
    assert.equal(s.closed.length, 0);
  });

  test('a new close callback replaces the old one without leaking listeners', (t) => {
    const s = setup(t);
    const second: string[] = [];
    const hook = renderHook(
      (p: { onClose: () => void }) =>
        useMenuDismiss(
          { current: s.menu as unknown as HTMLElement },
          s.trigger,
          p.onClose
        ),
      { onClose: s.onClose }
    );
    hook.rerender({ onClose: () => second.push('closed') });
    assert.equal(s.doc.count('pointerdown'), 1);
    s.doc.emit('pointerdown', { target: s.outside });
    win.dispatchEvent(new Event('resize'));
    assert.equal(s.closed.length, 0);
    assert.deepEqual(second, ['closed', 'closed']);
    hook.unmount();
    assert.equal(s.windowListeners(), 0);
  });
});

describe('useMoveMenuPosition', () => {
  const VIEWPORT = { clientHeight: 800, clientWidth: 1000 };

  function setup(
    t: TestContext,
    options: {
      move?: Rect;
      region?: Rect | null;
      menuWidth?: number;
      menuHeight?: number;
      connected?: boolean;
      items?: number;
    } = {}
  ) {
    stubGlobal('Node', FakeNode);
    const doc = emitterDocument({ documentElement: VIEWPORT });
    stubGlobal('document', doc);
    const scrolls: unknown[] = [];
    stubProperty(win, 'scrollBy', (arg: unknown) => scrolls.push(arg));
    const closed: string[] = [];
    const geometry = {
      move: options.move ?? rect(100, 100),
      region: options.region === undefined ? null : options.region
    };
    const trigger = {
      get isConnected() {
        return options.connected ?? true;
      },
      getBoundingClientRect: () => geometry.move,
      closest: (selector: string) => {
        if (selector !== '[data-analysis-scroll]') throw new Error(selector);
        return geometry.region
          ? { getBoundingClientRect: () => geometry.region }
          : null;
      }
    } as unknown as HTMLElement;
    const style: { left?: string; top?: string; maxHeight?: string } = {};
    const items = Array.from({ length: options.items ?? 2 }, () => {
      const item = {
        closest: () => menu,
        focus: () => {
          doc.activeElement = item;
        }
      };
      return item;
    });
    const menu = Object.assign(new FakeNode(), {
      style,
      offsetHeight: options.menuHeight ?? 100,
      getBoundingClientRect: () => ({ width: options.menuWidth ?? 150 }),
      contains: (node: unknown) => node === menu,
      querySelectorAll: () => items
    });
    const onClose = () => closed.push('closed');
    const listeners = trackListeners(t, win);
    const hook = renderHook(() =>
      useMoveMenuPosition(
        { current: menu as unknown as HTMLDivElement },
        trigger,
        onClose
      )
    );
    return {
      hook,
      menu,
      style,
      closed,
      scrolls,
      geometry,
      doc,
      items,
      listeners
    };
  }

  test('places the menu under the trigger and focuses its first item', (t) => {
    const s = setup(t);
    assert.deepEqual(s.style, {
      left: '100px',
      top: '124px',
      maxHeight: '668px'
    });
    assert.equal(s.doc.activeElement, s.items[0]);
    assert.deepEqual(s.scrolls, []);
    assert.deepEqual(s.closed, []);
    s.hook.unmount();
  });

  test('clamps the menu inside the left and right viewport edges', (t) => {
    const right = setup(t, { move: rect(950, 100) });
    assert.equal(right.style.left, '842px');
    right.hook.unmount();
    const left = setup(t, { move: rect(-50, 100) });
    assert.equal(left.style.left, '8px');
    left.hook.unmount();
  });

  test('opens above the trigger when the menu does not fit below it', (t) => {
    const s = setup(t, { move: rect(100, 680), menuHeight: 300 });
    assert.deepEqual(s.style, {
      left: '100px',
      top: '376px',
      maxHeight: '668px'
    });
    assert.deepEqual(s.scrolls, []);
    s.hook.unmount();
  });

  test('stays below when the menu fits and caps a tall menu to the room above', (t) => {
    const fits = setup(t, { move: rect(100, 100), menuHeight: 300 });
    assert.equal(fits.style.top, '124px');
    assert.equal(fits.style.maxHeight, '668px');
    fits.hook.unmount();
    const capped = setup(t, { move: rect(100, 700), menuHeight: 900 });
    assert.equal(capped.style.top, '8px');
    assert.equal(capped.style.maxHeight, '688px');
    capped.hook.unmount();
  });

  test('opens above when exactly zero room is left below the trigger', (t) => {
    const s = setup(t, { move: rect(100, 768) });
    assert.deepEqual(s.closed, []);
    assert.deepEqual(s.style, {
      left: '100px',
      top: '664px',
      maxHeight: '756px'
    });
    s.hook.unmount();
  });

  test('closes when the trigger is detached', (t) => {
    const s = setup(t, { connected: false });
    assert.deepEqual(s.closed, ['closed']);
    assert.deepEqual(s.style, {});
    s.hook.unmount();
  });

  test('closes when the trigger is scrolled out of its history region', (t) => {
    const below = setup(t, {
      move: rect(100, 500),
      region: rect(0, 0, 400, 500)
    });
    assert.deepEqual(below.closed, ['closed']);
    below.hook.unmount();
    const above = setup(t, {
      move: rect(100, -30),
      region: rect(0, 0, 400, 500)
    });
    assert.deepEqual(above.closed, ['closed']);
    above.hook.unmount();
    const inside = setup(t, {
      move: rect(100, 100),
      region: rect(0, 0, 400, 500)
    });
    assert.deepEqual(inside.closed, []);
    inside.hook.unmount();
  });

  test('follows the trigger while the page scrolls but ignores scrolling inside the menu', (t) => {
    const s = setup(t);
    s.geometry.move = rect(200, 300);
    win.dispatchEvent(eventAt('scroll', s.menu));
    assert.equal(s.style.top, '124px');
    win.dispatchEvent(eventAt('scroll', win));
    assert.deepEqual(s.style, {
      left: '200px',
      top: '324px',
      maxHeight: '468px'
    });
    s.geometry.move = rect(200, 800);
    win.dispatchEvent(eventAt('scroll', win));
    assert.deepEqual(s.closed, ['closed']);
    s.hook.unmount();
  });

  test('stops following the page after unmount', (t) => {
    const s = setup(t);
    s.hook.unmount();
    assert.equal(s.listeners(), 0);
    s.geometry.move = rect(200, 300);
    win.dispatchEvent(eventAt('scroll', win));
    assert.equal(s.style.top, '124px');
  });
});

describe('useRevealActiveMove', () => {
  interface Geometry {
    scrollTop: number;
    scrollHeight: number;
    clientHeight: number;
    region: { top: number; bottom: number };
    nodes: Record<number, { top: number; bottom: number }>;
  }

  function setup(geometry: Geometry) {
    const observers: Array<{
      callback: () => void;
      observed: unknown[];
      disconnected: number;
    }> = [];
    stubGlobal(
      'ResizeObserver',
      class {
        readonly entry: {
          callback: () => void;
          observed: unknown[];
          disconnected: number;
        } = { callback: () => {}, observed: [], disconnected: 0 };
        constructor(callback: () => void) {
          this.entry.callback = callback;
          observers.push(this.entry);
        }
        observe(target: unknown) {
          this.entry.observed.push(target);
        }
        disconnect() {
          this.entry.disconnected++;
        }
      }
    );
    const element = (id: number) => ({
      getBoundingClientRect: () => geometry.nodes[id]
    });
    const container = {
      scrollTop: geometry.scrollTop,
      get scrollHeight() {
        return geometry.scrollHeight;
      },
      get clientHeight() {
        return geometry.clientHeight;
      },
      getBoundingClientRect: () => geometry.region,
      querySelector: (selector: string) => {
        const id = /^\[data-analysis-node="(\d+)"\]$/.exec(selector)?.[1];
        return id !== undefined && geometry.nodes[Number(id)]
          ? element(Number(id))
          : null;
      },
      querySelectorAll: (selector: string) => {
        if (selector !== '[data-analysis-node]') throw new Error(selector);
        return Object.keys(geometry.nodes).map((id) => element(Number(id)));
      }
    };
    return { container, observers };
  }

  const mount = (container: object, active: boolean, current: number) =>
    renderHook(
      (p: { active: boolean; current: number }) =>
        useRevealActiveMove(
          { current: container as HTMLElement },
          p.active,
          p.current
        ),
      { active, current }
    );

  const base = {
    scrollHeight: 1000,
    clientHeight: 200,
    region: { top: 100, bottom: 300 }
  };

  test('does nothing while inactive', () => {
    const s = setup({
      ...base,
      scrollTop: 70,
      nodes: { 1: { top: 20, bottom: 60 } }
    });
    const hook = mount(s.container, false, 1);
    assert.equal(s.container.scrollTop, 70);
    assert.equal(s.observers.length, 0);
    hook.unmount();
  });

  test('scrolls to the top for the root node', () => {
    const s = setup({ ...base, scrollTop: 70, nodes: {} });
    const hook = mount(s.container, true, 0);
    assert.equal(s.container.scrollTop, 0);
    hook.unmount();
  });

  test('leaves the scroll position alone when the node is not rendered', () => {
    const s = setup({ ...base, scrollTop: 70, nodes: {} });
    const hook = mount(s.container, true, 5);
    assert.equal(s.container.scrollTop, 70);
    hook.unmount();
  });

  test('brings a move above the viewport to the top', () => {
    const s = setup({
      ...base,
      scrollTop: 200,
      nodes: { 3: { top: 40, bottom: 80 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 140);
    hook.unmount();
  });

  test('never scrolls above zero for a move near the top', () => {
    const s = setup({
      ...base,
      scrollTop: 10,
      nodes: { 3: { top: 20, bottom: 60 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 0);
    hook.unmount();
  });

  test('aligns a move below the viewport to the nearest row start', () => {
    const s = setup({
      ...base,
      scrollTop: 0,
      nodes: {
        1: { top: 100, bottom: 140 },
        2: { top: 160, bottom: 200 },
        3: { top: 280, bottom: 340 }
      }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 60);
    hook.unmount();
  });

  test('falls back to the move itself when no row start fits', () => {
    const s = setup({
      ...base,
      scrollTop: 0,
      nodes: { 3: { top: 280, bottom: 340 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 180);
    hook.unmount();
  });

  test('realigns a visible move to a row start within the scroll limit', () => {
    const nodes = {
      1: { top: 90, bottom: 110 },
      2: { top: 130, bottom: 150 },
      3: { top: 150, bottom: 190 }
    };
    const roomy = setup({ ...base, scrollTop: 30, scrollHeight: 700, nodes });
    const roomyHook = mount(roomy.container, true, 3);
    assert.equal(roomy.container.scrollTop, 60);
    roomyHook.unmount();
    const short = setup({ ...base, scrollTop: 30, scrollHeight: 250, nodes });
    const shortHook = mount(short.container, true, 3);
    assert.equal(short.container.scrollTop, 20);
    shortHook.unmount();
  });

  test('keeps a row start that is one pixel above the current offset', () => {
    const s = setup({
      ...base,
      scrollTop: 30,
      nodes: { 1: { top: 99, bottom: 119 }, 3: { top: 150, bottom: 190 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 29);
    hook.unmount();
  });

  test('re-reveals when the container resizes and disconnects on unmount', () => {
    const s = setup({
      ...base,
      scrollTop: 200,
      nodes: { 3: { top: 40, bottom: 80 } }
    });
    const hook = mount(s.container, true, 3);
    assert.deepEqual(s.observers[0]?.observed, [s.container]);
    s.container.scrollTop = 500;
    s.observers[0]?.callback();
    assert.equal(s.container.scrollTop, 440);
    hook.unmount();
    assert.equal(s.observers[0]?.disconnected, 1);
  });

  test('observes again for a new current node and disconnects the previous observer', () => {
    const s = setup({
      ...base,
      scrollTop: 200,
      nodes: { 3: { top: 40, bottom: 80 }, 4: { top: 10, bottom: 50 } }
    });
    const hook = mount(s.container, true, 3);
    hook.rerender({ active: true, current: 4 });
    assert.equal(s.observers.length, 2);
    assert.equal(s.observers[0]?.disconnected, 1);
    assert.equal(s.observers[1]?.disconnected, 0);
    hook.rerender({ active: false, current: 4 });
    assert.equal(s.observers[1]?.disconnected, 1);
    hook.unmount();
  });
});

describe('useMovePreview', () => {
  const emptyBoard = (): ChessBoard =>
    Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => ''));
  const move = (text: string): PreviewMove => ({
    text,
    board: emptyBoard()
  });
  const solutions = (): SolutionLine[] => [
    {
      id: 1,
      key: 'k1',
      moves: [move('Qa1'), move('Qb2')],
      variations: [{ id: 7, text: 'Kc3', moves: [move('Kc3')] }]
    }
  ];

  interface Scene {
    ratio: number;
    innerHeight: number;
    scrollY: number;
    scrollHeight: number;
    row: Rect;
    panel: Rect;
    move: Rect;
    connected: boolean;
  }

  const defaults = (): Scene => ({
    ratio: 1,
    innerHeight: 900,
    scrollY: 0,
    scrollHeight: 900,
    row: rect(0, 80, 400, 20),
    panel: rect(0, 0, 400, 900),
    move: rect(50, 80),
    connected: true
  });

  function setup(t: TestContext, patch: Partial<Scene> = {}) {
    const scene = { ...defaults(), ...patch };
    stubGlobal('Element', FakeElement);
    stubGlobal('document', {
      documentElement: {
        get scrollHeight() {
          return scene.scrollHeight;
        }
      }
    });
    stubProperty(win, 'devicePixelRatio', scene.ratio);
    stubProperty(win, 'innerHeight', scene.innerHeight);
    stubProperty(win, 'scrollY', scene.scrollY);
    const scrolls: unknown[][] = [];
    stubProperty(win, 'scrollBy', (...args: unknown[]) => scrolls.push(args));
    const frames: Array<() => void> = [];
    stubGlobal('requestAnimationFrame', (callback: () => void) =>
      frames.push(callback)
    );
    const element = Object.defineProperty(
      Object.assign(new FakeElement(), {
        getBoundingClientRect: () => scene.move,
        closest: (selector: string) => {
          if (selector === '[data-solution-row]')
            return { getBoundingClientRect: () => scene.row };
          if (selector === '[data-analysis-panel]')
            return { getBoundingClientRect: () => scene.panel };
          throw new Error(selector);
        }
      }),
      'isConnected',
      { get: () => scene.connected }
    ) as unknown as HTMLElement;
    const flushFrame = () => {
      const batch = frames.splice(0);
      actSync(() => batch.forEach((frame) => frame()));
    };
    return {
      scene,
      element,
      scrolls,
      flushFrame,
      listeners: trackListeners(t, win)
    };
  }

  const inContainer = (child: unknown) => ({
    current: {
      contains: (node: unknown) => node === child
    } as unknown as HTMLElement
  });

  interface Props {
    active: boolean;
    lines: SolutionLine[];
  }

  function mountPreview(
    container: ReturnType<typeof inContainer>,
    lines = solutions()
  ) {
    return renderHook(
      (p: Props) => useMovePreview(p.active, p.lines, container),
      { active: true, lines }
    );
  }

  const LOCATION = { solutionId: 1, moveIndex: 1 };
  const awayFromMoves = () =>
    Object.assign(new FakeElement(), { closest: () => null });

  test('shows nothing until a move is hovered', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    assert.equal(s.listeners(), 0);
    hook.unmount();
  });

  test('places the preview below the row, aligned with the hovered move', (t) => {
    const s = setup(t);
    const lines = solutions();
    const hook = mountPreview(inContainer(null), lines);
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.hoveredMove, lines[0]?.moves[1]);
    assert.deepEqual(hook.current.placement, { size: 224, left: 50, top: 106 });
    hook.unmount();
  });

  test('finds moves inside variations', (t) => {
    const s = setup(t);
    const lines = solutions();
    const hook = mountPreview(inContainer(null), lines);
    actSync(() =>
      hook.current.show(
        { solutionId: 1, variationId: 7, moveIndex: 0 },
        s.element,
        'focus'
      )
    );
    assert.equal(hook.current.hoveredMove, lines[0]?.variations[0]?.moves[0]);
    hook.unmount();
  });

  test('keeps the preview inside the analysis panel horizontally', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    s.scene.move = rect(300, 80);
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.placement?.left, 170);
    s.scene.move = rect(-20, 80);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement?.left, 6);
    hook.unmount();
  });

  test('shrinks to the panel width in whole 8 px steps', (t) => {
    const s = setup(t, { panel: rect(0, 0, 105, 900) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, { size: 88, left: 11, top: 106 });
    hook.unmount();
  });

  test('rounds placement to device pixels', (t) => {
    const s = setup(t, { ratio: 2, row: rect(0, 80.3, 400, 20) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, {
      size: 224,
      left: 50,
      top: 106.5
    });
    hook.unmount();
  });

  test('hides when there is no room left below the row', (t) => {
    const s = setup(t, { innerHeight: 112, scrollHeight: 112 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('scrolls the page for more room and places the preview after two frames', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(s.scrolls, [[0, 40]]);
    assert.equal(hook.current.placement, null);
    s.flushFrame();
    assert.equal(hook.current.placement, null);
    s.flushFrame();
    assert.deepEqual(hook.current.placement, { size: 88, left: 50, top: 106 });
    assert.deepEqual(s.scrolls, [[0, 40]]);
    hook.unmount();
  });

  test('limits the automatic scroll to the remaining page height', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 215 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(s.scrolls, [[0, 15]]);
    hook.unmount();
  });

  test('a pointer preview is dismissed when the pointer leaves the moves', (t) => {
    const s = setup(t);
    const hovered = new FakeElement();
    const hook = mountPreview(inContainer(hovered));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    const over = Object.assign(new FakeElement(), {
      closest: (selector: string) => {
        if (selector !== '[data-preview-move]') throw new Error(selector);
        return hovered;
      }
    });
    actSync(() => win.dispatchEvent(eventAt('pointermove', over)));
    assert.notEqual(hook.current.hoveredMove, undefined);
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('a pointer over a move outside the history container dismisses the preview', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(new FakeElement()));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    const foreign = Object.assign(new FakeElement(), {
      closest: () => new FakeElement()
    });
    actSync(() => win.dispatchEvent(eventAt('pointermove', foreign)));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a pointer moving over a non-element target dismisses the preview', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', win)));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('pointer movement is ignored while the page scrolls to make room', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.notEqual(hook.current.hoveredMove, undefined);
    s.flushFrame();
    s.flushFrame();
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a keyboard-focus preview ignores pointer movement', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.notEqual(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a pointer preview listens for pointer movement until it is hidden', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    assert.equal(s.listeners(), 3);
    actSync(() => hook.current.hide());
    assert.equal(s.listeners(), 0);
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    hook.unmount();
    assert.equal(s.listeners(), 0);
  });

  test('hide clears the preview and removes the placement listeners', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => hook.current.hide());
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement, null);
    assert.equal(s.listeners(), 0);
    hook.unmount();
  });

  test('re-places on scroll and resize and removes both listeners on unmount', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    s.scene.row = rect(0, 180, 400, 20);
    actSync(() => win.dispatchEvent(new Event('scroll')));
    assert.equal(hook.current.placement?.top, 206);
    s.scene.row = rect(0, 280, 400, 20);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement?.top, 306);
    hook.unmount();
    assert.equal(s.listeners(), 0);
  });

  test('stays shown when the solutions refresh but the hovered move still exists', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    const refreshed = solutions();
    hook.rerender({ active: true, lines: refreshed });
    assert.equal(hook.current.hoveredMove, refreshed[0]?.moves[1]);
    assert.deepEqual(hook.current.placement, { size: 224, left: 50, top: 106 });
    hook.unmount();
  });

  test('hides when the hovered move disappears from the solutions', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    hook.rerender({ active: true, lines: [] });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('hides when the anchor element left the document', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    s.scene.connected = false;
    hook.rerender({ active: true, lines: solutions() });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('hides when analysis becomes inactive', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    hook.rerender({ active: false, lines: solutions() });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });
});

describe('usePopeyeMoves', () => {
  const afterE4 = parseFEN(AFTER_E4_FEN);
  const afterD4 = parseFEN(AFTER_D4_FEN);
  const startBoard = parseFEN(STARTING_FEN);
  const candidate = (board: ChessBoard, to: number): PopeyeMove => ({
    text: 'move',
    board,
    intent: { from: 52, to, capture: 0, via: 0, exchange: false }
  });
  const E4 = candidate(afterE4, 36);
  const D4 = candidate(afterD4, 35);

  interface Calls {
    resolve: unknown[][];
    cancel: number;
  }

  function resolver(
    t: TestContext,
    answer: (side: 'w' | 'b') => Promise<PopeyeMove[]>
  ): Calls {
    const calls: Calls = { resolve: [], cancel: 0 };
    t.mock.method(
      PopeyeMoveResolver.prototype,
      'resolve',
      (...args: unknown[]) => {
        calls.resolve.push(args);
        return answer(args[1] as 'w' | 'b');
      }
    );
    t.mock.method(PopeyeMoveResolver.prototype, 'cancel', () => {
      calls.cancel++;
    });
    return calls;
  }

  interface Position {
    active: boolean;
    fen: string;
    board: ChessBoard;
    previousMove?: { from: number; to: number };
  }

  const START: Position = {
    active: true,
    fen: STARTING_FEN,
    board: startBoard
  };

  function mount(
    commits: Array<[PopeyeMove, string]>,
    notes: Array<[string, string]>,
    position: Position = START
  ) {
    return renderHook(
      (p: Position) =>
        usePopeyeMoves({
          ...p,
          onCommit: (move, fen) => commits.push([move, fen]),
          onNotify: (message, type) => notes.push([message, type])
        }),
      position
    );
  }

  const startContext = positionContext(STARTING_FEN);
  const settle = () => actAsync(nextTask);

  test('commits a single unambiguous move with the serialized resulting position', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(calls.resolve, [
      [serializePosition(startBoard, startContext), 'w', 52, 36, undefined]
    ]);
    assert.deepEqual(commits, [[E4, serializePosition(afterE4, startContext)]]);
    assert.equal(hook.current.pending, false);
    assert.deepEqual(hook.current.choices, []);
    assert.equal(hook.current.previousMove, undefined);
    hook.unmount();
  });

  test('asks for the black side when a black piece moves', async (t) => {
    const calls = resolver(t, () => Promise.resolve([]));
    const hook = mount([], []);
    await actAsync(() => hook.current.move(1, 4, 3, 4));
    assert.deepEqual(
      calls.resolve.map((args) => [args[1], args[2], args[3]]),
      [['b', 12, 28]]
    );
    hook.unmount();
  });

  test('a neutral piece is resolved for both sides and the candidates are merged', async (t) => {
    const calls = resolver(t, (side) =>
      Promise.resolve(side === 'w' ? [E4] : [D4])
    );
    const commits: Array<[PopeyeMove, string]> = [];
    const board = startBoard.map((rank) => [...rank]);
    board[6]![4] = 'nP';
    const hook = mount(commits, [], { ...START, board });
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(
      calls.resolve.map((args) => args[1]),
      ['w', 'b']
    );
    assert.deepEqual(commits, []);
    assert.deepEqual(hook.current.choices, [E4, D4]);
    hook.unmount();
  });

  test('identical candidate boards collapse to one commit', async (t) => {
    const duplicate = { ...E4, text: 'again' };
    resolver(t, () => Promise.resolve([E4, duplicate]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(commits, [
      [duplicate, serializePosition(afterE4, startContext)]
    ]);
    assert.deepEqual(hook.current.choices, []);
    hook.unmount();
  });

  test('ambiguous results are offered as choices and choosing one commits it', async (t) => {
    resolver(t, () => Promise.resolve([E4, D4]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(hook.current.choices, [E4, D4]);
    assert.deepEqual(commits, []);
    assert.equal(hook.current.pending, false);
    actSync(() => hook.current.choose(D4));
    assert.deepEqual(commits, [[D4, serializePosition(afterD4, startContext)]]);
    assert.deepEqual(hook.current.choices, []);
    hook.unmount();
  });

  test('no legal candidate leaves everything unchanged', async (t) => {
    resolver(t, () => Promise.resolve([]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(commits, []);
    assert.deepEqual(hook.current.choices, []);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('an empty source square or an inactive board never reaches the solver', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const hook = mount([], []);
    await actAsync(() => hook.current.move(4, 4, 3, 4));
    assert.deepEqual(calls.resolve, []);
    assert.equal(hook.current.pending, false);
    hook.rerender({ ...START, active: false });
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(calls.resolve, []);
    hook.unmount();
  });

  test('pending is true while the solver runs', async (t) => {
    const answer = deferred<PopeyeMove[]>();
    resolver(t, () => answer.promise);
    const hook = mount([], []);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    assert.equal(hook.current.pending, true);
    answer.resolve([]);
    await actAsync(() => running);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('an answer arriving after the position changed is ignored', async (t) => {
    const answer = deferred<PopeyeMove[]>();
    const calls = resolver(t, () => answer.promise);
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    const cancelled = calls.cancel;
    hook.rerender({ ...START, fen: AFTER_E4_FEN, board: afterE4 });
    assert.equal(calls.cancel, cancelled + 2);
    assert.equal(hook.current.pending, false);
    answer.resolve([E4]);
    await actAsync(() => running);
    assert.deepEqual(commits, []);
    assert.deepEqual(hook.current.choices, []);
    hook.unmount();
  });

  test('a newer move supersedes an older one that is still pending', async (t) => {
    const first = deferred<PopeyeMove[]>();
    const second = deferred<PopeyeMove[]>();
    const answers = [first, second];
    resolver(t, () => answers.shift()!.promise);
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    let one: Promise<void> = Promise.resolve();
    let two: Promise<void> = Promise.resolve();
    actSync(() => {
      one = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    actSync(() => {
      two = hook.current.move(6, 3, 4, 3);
    });
    await settle();
    second.resolve([D4]);
    await actAsync(() => two);
    first.resolve([E4]);
    await actAsync(() => one);
    assert.deepEqual(commits, [[D4, serializePosition(afterD4, startContext)]]);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('cancel clears the choices and stops the solver', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4, D4]));
    const hook = mount([], []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(hook.current.choices, [E4, D4]);
    const before = calls.cancel;
    actSync(() => hook.current.cancel());
    assert.deepEqual(hook.current.choices, []);
    assert.equal(calls.cancel, before + 1);
    hook.unmount();
  });

  test('unmounting cancels a pending solver request', async (t) => {
    const answer = deferred<PopeyeMove[]>();
    const calls = resolver(t, () => answer.promise);
    const hook = mount([], []);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    const before = calls.cancel;
    hook.unmount();
    assert.equal(calls.cancel, before + 1);
    answer.resolve([E4]);
    await running;
  });

  test('solver errors are reported; aborts are silent', async (t) => {
    const failures: unknown[] = [
      new Error('Popeye failed'),
      'text',
      new DOMException('Position changed', 'AbortError')
    ];
    resolver(t, () => Promise.reject(failures.shift()));
    const notes: Array<[string, string]> = [];
    const hook = mount([], notes);
    for (let attempt = 0; attempt < 3; attempt++)
      await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(notes, [
      ['Popeye failed', 'error'],
      ['Popeye could not check this move.', 'error']
    ]);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('an error from a superseded request is not reported', async (t) => {
    let fail: (error: Error) => void = () => {};
    const answer = new Promise<PopeyeMove[]>((_, reject) => {
      fail = reject;
    });
    resolver(t, () => answer);
    const notes: Array<[string, string]> = [];
    const hook = mount([], notes);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    hook.rerender({ ...START, fen: AFTER_E4_FEN, board: afterE4 });
    fail(new Error('late failure'));
    await actAsync(() => running);
    assert.deepEqual(notes, []);
    hook.unmount();
  });

  test('the committed move is remembered for the new position only', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const given = { from: 1, to: 2 };
    const hook = mount([], [], { ...START, previousMove: given });
    assert.deepEqual(hook.current.previousMove, given);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.equal(calls.resolve[0]?.[4], given);
    const nextFen = serializePosition(afterE4, startContext);
    hook.rerender({
      active: true,
      fen: nextFen,
      board: afterE4,
      previousMove: given
    });
    assert.deepEqual(hook.current.previousMove, E4.intent);
    hook.rerender({
      active: true,
      fen: AFTER_D4_FEN,
      board: afterD4,
      previousMove: given
    });
    assert.deepEqual(hook.current.previousMove, given);
    hook.unmount();
  });
});

describe('useTreeNavigation', () => {
  const snapshot = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });
  const root = createAnalysisTree(snapshot(STARTING_FEN));
  const afterE4Tree = appendAnalysisPosition(root, snapshot(AFTER_E4_FEN));
  const branched = appendAnalysisPosition(
    { ...afterE4Tree, current: 0 },
    snapshot(AFTER_D4_FEN)
  );
  const D5_FEN = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

  function mount(initial: AnalysisTree, backup: AnalysisTree | null = null) {
    const applied: AnalysisTree[] = [];
    const backups: Array<AnalysisTree | null> = [];
    const hook = renderHook(
      (p: { tree: AnalysisTree; backup: AnalysisTree | null }) =>
        useTreeNavigation({
          tree: p.tree,
          applyTree: (tree) => applied.push(tree),
          historyBackup: p.backup,
          setHistoryBackup: (value) => backups.push(value)
        }),
      { tree: initial, backup }
    );
    return { hook, applied, backups };
  }

  test('at the root only redo is available', () => {
    const { hook } = mount({ ...afterE4Tree, current: 0 });
    assert.equal(hook.current.canUndo, false);
    assert.equal(hook.current.canRedo, true);
    hook.unmount();
  });

  test('at the end of a line only undo is available', () => {
    const { hook } = mount(afterE4Tree);
    assert.equal(hook.current.canUndo, true);
    assert.equal(hook.current.canRedo, false);
    hook.unmount();
  });

  test('undo selects the parent and redo moves to the next node', () => {
    const { hook, applied } = mount(afterE4Tree);
    actSync(() => hook.current.undo());
    assert.deepEqual(
      applied.map((tree) => tree.current),
      [0]
    );
    hook.rerender({ tree: { ...afterE4Tree, current: 0 }, backup: null });
    actSync(() => hook.current.redo());
    assert.deepEqual(
      applied.map((tree) => tree.current),
      [0, 1]
    );
    hook.unmount();
  });

  test('redo prefers the most recently visited branch', () => {
    const { hook, applied } = mount({ ...branched, current: 0 });
    assert.equal(branched.preferred[0], 2);
    actSync(() => hook.current.redo());
    assert.deepEqual(
      applied.map((tree) => tree.current),
      [2]
    );
    hook.unmount();
  });

  test('undo at the root and redo at the end do nothing', () => {
    const atRoot = mount(root);
    actSync(() => atRoot.hook.current.undo());
    actSync(() => atRoot.hook.current.redo());
    assert.deepEqual(atRoot.applied, []);
    atRoot.hook.unmount();
    const atEnd = mount(afterE4Tree);
    actSync(() => atEnd.hook.current.redo());
    assert.deepEqual(atEnd.applied, []);
    atEnd.hook.unmount();
  });

  test('jumpTo selects a node and returns the same tree for unknown ids', () => {
    const { hook, applied } = mount(afterE4Tree);
    actSync(() => hook.current.jumpTo(0));
    actSync(() => hook.current.jumpTo(99));
    assert.equal(applied[0]?.current, 0);
    assert.equal(applied[1], afterE4Tree);
    hook.unmount();
  });

  test('playLine clears the history backup and plays the line up to the chosen ply', () => {
    const { hook, applied, backups } = mount(root);
    const e4: PreviewMove = {
      text: 'e4',
      board: parseFEN(AFTER_E4_FEN),
      fen: AFTER_E4_FEN
    };
    const d5: PreviewMove = {
      text: 'd5',
      board: parseFEN(D5_FEN),
      fen: D5_FEN
    };
    actSync(() => hook.current.playLine([e4, d5], 0));
    assert.deepEqual(backups, [null]);
    assert.equal(applied[0]?.current, 1);
    assert.equal(applied[0]?.nodes[1]?.note.text, 'e4');
    assert.equal(applied[0]?.nodes[2], undefined);
    actSync(() => hook.current.playLine([e4, d5], 5));
    assert.equal(applied[1], root);
    hook.unmount();
  });

  test('editHistory backs up the tree before applying a real edit', () => {
    const { hook, applied, backups } = mount(branched);
    actSync(() => hook.current.editHistory({ type: 'delete', id: 1 }));
    assert.deepEqual(backups, [branched]);
    assert.equal(applied[0]?.nodes[1], undefined);
    hook.unmount();
  });

  test('editHistory with no effect neither applies nor backs up', () => {
    const { hook, applied, backups } = mount(branched);
    actSync(() => hook.current.editHistory({ type: 'delete', id: 99 }));
    assert.deepEqual(applied, []);
    assert.deepEqual(backups, []);
    hook.unmount();
  });

  test('restoreHistoryEdit re-applies the backup and clears it', () => {
    const { hook, applied, backups } = mount(afterE4Tree, branched);
    assert.equal(hook.current.canRestoreHistoryEdit, true);
    actSync(() => hook.current.restoreHistoryEdit());
    assert.deepEqual(applied, [branched]);
    assert.deepEqual(backups, [null]);
    hook.unmount();
  });

  test('restoreHistoryEdit without a backup does nothing', () => {
    const { hook, applied, backups } = mount(afterE4Tree);
    assert.equal(hook.current.canRestoreHistoryEdit, false);
    actSync(() => hook.current.restoreHistoryEdit());
    assert.deepEqual(applied, []);
    assert.deepEqual(backups, []);
    hook.unmount();
  });
});
