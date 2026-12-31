import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DEFAULT_ANALYSIS_SETTINGS } from 'problemist/popeye';

import { type AnalysisState, PopeyeClient } from '@/lib/engines/popeye/client';

import { popeyeSession as session } from './popeyeSession';

describe('Popeye client lifecycle', () => {
  test('a warm spare worker serves the next search and is terminated on destroy', () => {
    const { client, workers } = session();
    client.warm();
    client.warm();
    assert.equal(workers.length, 1);
    client.start('first', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(workers.length, 1);
    client.warm();
    assert.equal(workers.length, 2);
    client.start('second', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(workers.length, 2);
    assert.ok(workers[0]!.terminated);
    client.warm();
    client.destroy();
    assert.ok(workers.every((worker) => worker.terminated));
  });

  test('a spare worker that became ready before the search is not waited for again', () => {
    const { client, workers, states } = session();
    client.warm();
    workers[0]!.emit({ type: 'ready' });
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(states.at(-1)?.status, 'running');
    assert.equal(workers[0]!.messages.length, 1);
    client.destroy();
  });

  test('stopping reports an incomplete search and releases the worker', () => {
    const { client, workers, states } = session();
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    workers[0]!.emit({ type: 'ready' });
    client.stop();
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['stopped', 'Stopped. The search is incomplete.']
    );
    assert.ok(workers[0]!.terminated);
  });

  test('a worker error fails the search once and a stale error is ignored', () => {
    const { client, workers, states } = session();
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    const first = workers[0]!;
    let prevented = 0;
    const event = {
      preventDefault: () => {
        prevented += 1;
      }
    } as unknown as ErrorEvent;
    first.onerror!(event);
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['error', 'Popeye could not run. Reload the engine and try again.']
    );
    const count = states.length;
    first.onerror!(event);
    assert.equal(prevented, 1);
    assert.equal(states.length, count);
  });

  test('engine errors, load timeouts and unusable messages end or keep the search', (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const { client, workers, states } = session();
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    workers[0]!.emit(null);
    workers[0]!.emit('ready');
    workers[0]!.emit({ type: 'output', text: 7 });
    assert.equal(states.at(-1)?.status, 'loading');
    context.mock.timers.tick(30_000);
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['error', 'Popeye could not load. Check your connection and try again.']
    );
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    workers[1]!.emit({ type: 'error', text: 'Popeye said no' });
    assert.equal(states.at(-1)?.message, 'Popeye said no');
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    workers[2]!.emit({ type: 'error' });
    assert.equal(states.at(-1)?.message, 'Popeye could not run this problem.');
    client.destroy();
  });

  test('output beyond the limit stops the search with a reason', () => {
    const { client, workers, states } = session();
    client.start('problem', { ...DEFAULT_ANALYSIS_SETTINGS, seconds: 0 });
    workers[0]!.emit({ type: 'ready' });
    workers[0]!.emit({ type: 'output', text: 'x'.repeat(512 * 1024) });
    assert.equal(states.at(-1)?.status, 'running');
    workers[0]!.emit({ type: 'output', text: 'y' });
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['stopped', 'Output limit reached. Narrow the problem and run it again.']
    );
    assert.ok(workers[0]!.terminated);
  });

  test('no time has passed before the first search', () => {
    const { client, states } = session();
    client.stop();
    assert.deepEqual(
      states.map(({ status, elapsedMs }) => [status, elapsedMs]),
      [['stopped', 0]]
    );
  });

  test('a position limit keeps what was found and tells that more may exist', () => {
    const { client, workers, states } = session();
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    workers[0]!.emit({ type: 'ready' });
    workers[0]!.emit({ type: 'output', text: '1.Qg6-g7 #' });
    workers[0]!.emit({ type: 'limit' });
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message, states.at(-1)?.output],
      [
        'stopped',
        'Output limit reached. Narrow the problem and run it again.',
        '1.Qg6-g7 #'
      ]
    );
    assert.ok(workers[0]!.terminated);
  });

  test('a failing spare is replaced and a worker that cannot start is reported', () => {
    const { client, workers } = session();
    client.warm();
    const spare = workers[0]!;
    spare.onerror!({} as ErrorEvent);
    assert.ok(spare.terminated);
    client.warm();
    assert.equal(workers.length, 2);
    spare.onerror!({} as ErrorEvent);
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(workers.length, 2);
    assert.equal(workers[1]!.terminated, false);
    client.destroy();

    const states: AnalysisState[] = [];
    const broken = new PopeyeClient(
      (state) => states.push(state),
      () => {
        throw new Error('blocked');
      }
    );
    broken.warm();
    broken.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['error', 'Your browser could not start the analysis worker.']
    );
  });

  test('time runs from the moment the engine is ready', (t) => {
    let now = 1000;
    t.mock.method(performance, 'now', () => now);
    const { client, workers, states } = session();
    const elapsed = () => states.at(-1)?.elapsedMs;
    client.warm();
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    assert.deepEqual([states.at(-1)?.status, elapsed()], ['loading', 0]);
    assert.equal(workers[0]!.messages.length, 0);
    workers[0]!.emit({ type: 'ready' });
    assert.deepEqual([states.at(-1)?.status, elapsed()], ['running', 0]);
    now = 1250;
    workers[0]!.emit({ type: 'output', text: 'a' });
    assert.equal(elapsed(), 250);
    client.start('next', DEFAULT_ANALYSIS_SETTINGS);
    client.stop();
    assert.equal(elapsed(), 0);
  });

  test('a search without a time limit is never timed out', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const run = (seconds: number) => {
      const { client, workers, states } = session();
      client.start('problem', { ...DEFAULT_ANALYSIS_SETTINGS, seconds });
      workers[0]!.emit({ type: 'ready' });
      t.mock.timers.tick(999);
      const before = states.at(-1)?.status;
      t.mock.timers.tick(1);
      const after = states.at(-1)?.status;
      client.destroy();
      return [before, after];
    };
    assert.deepEqual(run(1), ['running', 'timeout']);
    assert.deepEqual(run(0), ['running', 'running']);
  });
});
