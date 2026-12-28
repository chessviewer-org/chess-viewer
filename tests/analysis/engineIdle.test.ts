import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';

import { ENGINE_IDLE_MS } from '@/lib/engines/core/limits';
import { DEFAULT_ANALYSIS_SETTINGS } from '@/lib/engines/stockfish/settings';
import { createStockfishAdapter } from '@/modules/analysis/session/stockfish';

import { stubGlobal } from '@tests/support/globals';

import { harness } from './analysisFixtures';
import {
  advance,
  BASE,
  fakeAdapter,
  fakeTimers,
  mountSession
} from './engineSessionSetup';

const releases = (adapter: ReturnType<typeof fakeAdapter>) =>
  adapter.calls.filter((call) => call === 'release').length;

describe('an engine nobody uses', () => {
  for (const [name, props] of [
    ['closed', { ...BASE, active: false }],
    ['switched off', { ...BASE, enabled: false }]
  ] as const)
    test(`is released a minute after it is ${name}`, (t) => {
      fakeTimers(t);
      const adapter = fakeAdapter();
      const hook = mountSession(adapter);
      advance(t, ENGINE_IDLE_MS);
      assert.equal(releases(adapter), 0);
      hook.rerender(props);
      advance(t, ENGINE_IDLE_MS - 1);
      assert.equal(releases(adapter), 0);
      advance(t, 1);
      assert.equal(releases(adapter), 1);
      hook.unmount();
    });

  test('stays when the panel opens again in time', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter);
    hook.rerender({ ...BASE, active: false });
    advance(t, ENGINE_IDLE_MS - 1);
    hook.rerender(BASE);
    advance(t, ENGINE_IDLE_MS);
    assert.equal(releases(adapter), 0);
    hook.unmount();
  });

  test('is not released once the page is left', (t) => {
    fakeTimers(t);
    const adapter = fakeAdapter();
    const hook = mountSession(adapter, { ...BASE, active: false });
    hook.unmount();
    advance(t, ENGINE_IDLE_MS);
    assert.equal(releases(adapter), 0);
  });

  test('Stockfish starts again after its worker is gone', () => {
    const { client, workers, states } = harness();
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    client.destroy();
    assert.equal(workers[0]!.terminated, true);
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    workers[1]!.say('uciok');
    workers[1]!.say('readyok');
    assert.equal(states.at(-1)?.status, 'running');
    client.destroy();
  });

  test('releasing Stockfish ends its worker', () => {
    const ended: string[] = [];
    stubGlobal(
      'Worker',
      class {
        postMessage() {}
        terminate() {
          ended.push('terminated');
        }
      }
    );
    const adapter = createStockfishAdapter(() => {});
    adapter.start({
      fen: STARTING_FEN,
      settings: DEFAULT_ANALYSIS_SETTINGS,
      threat: false
    });
    adapter.pause();
    assert.deepEqual(ended, []);
    adapter.release?.();
    assert.deepEqual(ended, ['terminated']);
  });
});
