import { afterEach, type TestContext } from 'node:test';

import type { Notify } from '@/lib/engines/core/types';
import type {
  EngineAdapter,
  SessionState
} from '@/modules/analysis/session/controller';
import { type EvaluationStore } from '@/modules/analysis/session/evaluationStore';
import { useEngineSession } from '@/modules/analysis/session/hooks/useEngineSession';

import { actSync, renderHook } from '@tests/support/dom';
import { storage } from '@tests/support/engineSessionEnv';
import { restoreStubs } from '@tests/support/globals';

afterEach(() => {
  restoreStubs();
  storage.clear();
});

export const fakeTimers = (t: TestContext) =>
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });

export const advance = (t: TestContext, ms: number) =>
  actSync(() => t.mock.timers.tick(ms));

export interface Probe extends SessionState {
  value: string;
}

export const IDLE: Probe = { status: 'idle', message: '', value: '' };

export const LOADING: Probe = { status: 'loading', message: '', value: '' };

const keepIncoming = (_previous: Probe, incoming: Probe) => incoming;

export const done = (value: string): Probe => ({
  status: 'complete',
  message: '',
  value
});

export const running = (value: string): Probe => ({
  status: 'running',
  message: '',
  value
});

export function fakeAdapter() {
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
    release: () => calls.push('release'),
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

export const BASE: SessionProps = {
  request: 'e4',
  active: true,
  enabled: true,
  retry: 0
};

export function mountSession(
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

export class FakeNode extends EventTarget {}

export class FakeElement extends FakeNode {}

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
}

export const rect = (
  left: number,
  top: number,
  width = 40,
  height = 20
): Rect => ({
  left,
  top,
  width,
  right: left + width,
  bottom: top + height
});

export function trackListeners(t: TestContext, target: EventTarget) {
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

export function emitterDocument(extra: object = {}) {
  const handlers = new Map<string, Set<(event: unknown) => void>>();
  const focus: { activeElement: unknown } = { activeElement: null };
  return Object.assign(
    focus,
    {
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

export function eventAt(type: string, target: unknown): Event {
  const event = new Event(type);
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

export const AFTER_E4_FEN =
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

export const AFTER_D4_FEN =
  'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1';
