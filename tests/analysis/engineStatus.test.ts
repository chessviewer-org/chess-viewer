import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { parseFEN } from 'problemist/fairy';

import type { Notify } from '@/lib/engines/core/types';
import { useStartError } from '@/modules/analysis/hooks/useStartError';
import {
  engineStatus,
  popeyeStatus
} from '@/modules/analysis/session/engineStatus';
import { useElapsedTime } from '@/modules/analysis/session/hooks/useElapsedTime';
import { useEngineControls } from '@/modules/analysis/session/hooks/useEngineControls';
import { safeLineArrows } from '@/modules/analysis/session/safeArrows';

import { actSync, renderHook } from '@tests/support/dom';
import { storage } from '@tests/support/engineSessionEnv';
import { stubGlobal } from '@tests/support/globals';

import { advance, fakeTimers } from './engineSessionSetup';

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
    assert.equal(hook.current, 500);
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
    assert.equal(hook.current, 0);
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

  const found = (solutions: number, tries = 0, setPlay = 0) => ({
    solutions,
    tries,
    setPlay
  });

  test('popeye names tries and set play apart from solutions', () => {
    const label = (counts: ReturnType<typeof found>) =>
      popeyeStatus({ status: 'complete', elapsedMs: 100 }, counts, 0, true);
    assert.equal(label(found(0, 3)), '0 solutions · 3 tries · 0.1 s');
    assert.equal(
      label(found(1, 1, 2)),
      '1 solution · 1 try · 2 set play · 0.1 s'
    );
  });

  test('popeye labels pluralise the solution count', () => {
    const popeye = (status: string) => ({ status, elapsedMs: 1250 });
    assert.equal(
      popeyeStatus(popeye('loading'), found(0), 0, true),
      'Loading…'
    );
    assert.equal(
      popeyeStatus(popeye('running'), found(0), 3400, true),
      'Searching · 3.4 s'
    );
    assert.equal(
      popeyeStatus(popeye('complete'), found(0), 0, true),
      '0 solutions · 1.3 s'
    );
    assert.equal(
      popeyeStatus(popeye('complete'), found(1), 0, true),
      '1 solution · 1.3 s'
    );
    assert.equal(
      popeyeStatus(popeye('complete'), found(2), 0, true),
      '2 solutions · 1.3 s'
    );
    assert.equal(
      popeyeStatus(popeye('error'), found(0), 0, true),
      'Check problem'
    );
    assert.equal(
      popeyeStatus(popeye('timeout'), found(0), 0, true),
      'Time limit reached'
    );
    assert.equal(popeyeStatus(popeye('idle'), found(0), 0, true), 'Ready');
    assert.equal(popeyeStatus(popeye('idle'), found(0), 0, false), 'Paused');
  });
});

describe('safeLineArrows', () => {
  test('draws an arrow for the first move of each line', () => {
    const afterE4 = parseFEN(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'
    );
    assert.deepEqual(
      safeLineArrows(STARTING_FEN, [{ text: 'e4', board: afterE4 }], 'threat'),
      [{ from: [6, 4], to: [4, 4], rank: 0, tone: 'threat' }]
    );
  });

  test('returns no arrows for an unparseable position instead of throwing', () => {
    assert.deepEqual(
      safeLineArrows('not a fen', [
        { text: '', board: parseFEN(STARTING_FEN) }
      ]),
      []
    );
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
