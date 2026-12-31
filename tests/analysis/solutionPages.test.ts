import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { PopeyeAnalysisPanel } from '@/modules/analysis/components/PopeyeAnalysisPanel';

import { settle, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import { runPopeye } from '@tests/support/popeye';

import {
  arrows,
  enabled,
  open,
  openPosition,
  ScriptedWorker,
  status
} from './scriptedPanel';

const PROBLEM =
  'BeginProblem\nStipulation h#2\nPieces White Kc7 Pd7\nPieces Black Ka7 Pg2 Sb8\nEndProblem';
const range = () =>
  screen.getByRole('navigation', { name: 'Solution pages' }).textContent;
const go = (name: string) => user.click(screen.getByRole('button', { name }));

describe('pages of Popeye solutions', () => {
  test('asks for every solution and counts what an unfinished search found', async () => {
    const worker = await open(PopeyeAnalysisPanel, PROBLEM);
    await worker.say({ type: 'ready' });
    await waitFor(() => worker.sent.length === 1, 'the question');
    const { input } = worker.sent[0] as { input: string };
    assert.match(input, /MaxSolutions 1000000 /);
    const { output, moves } = await runPopeye(input);
    await worker.say(
      { type: 'output', text: output, moves },
      { type: 'limit' }
    );
    await waitFor(() => status().startsWith('8 solutions · '), 'the count');
    assert.notEqual(
      screen.queryByText(
        'Output limit reached. Narrow the problem and run it again.'
      ),
      null
    );
    assert.deepEqual(
      arrows.map(({ rank }) => rank),
      [0]
    );
    const shown = () =>
      [...document.querySelectorAll('[data-solution-slot]')].map((slot) =>
        [
          slot.getAttribute('data-solution-slot'),
          slot.textContent !== ''
        ].join()
      );
    const open3 = ['1,true', '2,true', '3,true'];
    const steps = () =>
      enabled('First page', 'Previous page', 'Next page', 'Last page');
    assert.deepEqual([range(), shown()], ['1–3 / 8', open3]);
    assert.deepEqual(steps(), [false, false, true, true]);
    go('Next page');
    assert.deepEqual(
      [range(), shown()],
      ['4–6 / 8', ['4,true', '5,true', '6,true']]
    );
    assert.deepEqual(steps(), [true, true, true, true]);
    go('Last page');
    assert.deepEqual(
      [range(), shown()],
      ['7–8 / 8', ['7,true', '8,true', '9,false']]
    );
    assert.deepEqual(steps(), [true, true, false, false]);
    go('Previous page');
    assert.equal(range(), '4–6 / 8');
    go('First page');
    assert.deepEqual([range(), shown()], ['1–3 / 8', open3]);
    const show = (count: string) =>
      user.type(screen.getByLabelText(/^Visible solutions/), count);
    go('Next page');
    show('5');
    assert.equal(range(), '1–5 / 8');
    go('Last page');
    assert.equal(range(), '6–8 / 8');
    show('1');
    assert.equal(range(), '6 / 8');
    show('3');
    assert.equal(range(), '4–6 / 8');
    await settle();
    assert.equal(worker.sent.length, 1);
  });

  test('another position starts at its first page', async () => {
    const [first, other] = ['Pg4', 'Pg3'].map((pawn) =>
      PROBLEM.replace('Pg2', pawn)
    ) as [string, string];
    const asked = () =>
      ScriptedWorker.started.filter(({ sent }) => sent.length > 0).length;
    await open(PopeyeAnalysisPanel, first);
    const answer = async (search: number) => {
      const worker = await waitFor(
        () => ScriptedWorker.started[search],
        'the engine'
      );
      await worker.say({ type: 'ready' });
      await waitFor(() => worker.sent.length === 1, 'the question');
      const { output, moves } = await runPopeye(PROBLEM);
      await worker.say(
        { type: 'output', text: output, moves },
        { type: 'done' }
      );
      await waitFor(() => status().startsWith('8 solutions · '), 'the count');
    };
    await answer(0);
    openPosition(other);
    await answer(1);
    go('Next page');
    assert.equal(range(), '4–6 / 8');
    openPosition(first);
    assert.equal(range(), '1–3 / 8');
    assert.equal(asked(), 2);
  });
});
