import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { engineLog, installFakeEngines } from '@tests/support/fakeEngines';
import { POPEYE_PROBLEMS } from '@tests/support/popeyeProblems';

installFakeEngines();
beforeEach(async () => {
  await resetBrowser();
  engineLog.splice(0);
});
afterEach(cleanup);

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function analysisToggle() {
  return screen.getAllByRole('button', { name: 'Computer analysis' })[0]!;
}

function panelText() {
  const id = analysisToggle().getAttribute('aria-controls') ?? '';
  return (
    document.querySelector(`#${id}`)?.textContent.replaceAll(/\s+/g, ' ') ?? ''
  );
}

async function openAnalysis() {
  await visit('/');
  user.click(analysisToggle());
  await waitFor(
    () => screen.queryByRole('button', { name: 'Show Nf3 on the board' }),
    'the engine line'
  );
}

function commandsSince(mark: number) {
  return engineLog.slice(mark);
}

describe('Stockfish analysis panel', () => {
  test('searches the editor position and shows the engine line', async () => {
    await openAnalysis();
    assert.equal(analysisToggle().getAttribute('aria-pressed'), 'true');
    assert.deepEqual(engineLog.slice(0, 3), [
      'start /wasm/stockfish/stockfish-18-lite-single.js',
      'setoption name CanOutputEngineDownloadProgress',
      'uci'
    ]);
    assert.deepEqual(engineLog.slice(-2), [
      `position fen ${START_FEN}`,
      'go movetime 10000'
    ]);
    assert.ok(engineLog.includes('setoption name MultiPV value 3'));
    assert.match(panelText(), /Depth 14/);
    assert.match(panelText(), /\+0\.3 ?1\. ?e4 ?e5 ?2\. ?Nf3$/);
  });

  test('stepping into the line analyses the reached position', async () => {
    await openAnalysis();
    const mark = engineLog.length;
    user.click(screen.getByRole('button', { name: 'Show e5 on the board' }));
    await waitFor(
      () => commandsSince(mark).some((command) => command.startsWith('go')),
      'the follow-up search'
    );
    assert.match(
      commandsSince(mark).find((command) => command.startsWith('position'))!,
      /^position fen rnbqkbnr\/pppp1ppp\/8\/4p3\/4P3\/8\/PPPP1PPP\/RNBQKBNR w KQkq /
    );
    assert.equal(
      screen
        .getByRole('button', { name: 'Analysis move: e5' })
        .getAttribute('aria-current'),
      'step'
    );
    user.click(screen.getByRole('button', { name: 'Previous move' }));
    await settle();
    assert.equal(
      screen
        .getByRole('button', { name: 'Analysis move: e4' })
        .getAttribute('aria-current'),
      'step'
    );
  });

  test('the threat button analyses the position with the other side to move', async () => {
    await openAnalysis();
    const mark = engineLog.length;
    user.click(
      screen.getByRole('button', { name: "Show the opponent's threat" })
    );
    await waitFor(
      () => commandsSince(mark).some((command) => command.startsWith('go')),
      'the threat search'
    );
    assert.match(
      commandsSince(mark).find((command) => command.startsWith('position'))!,
      /^position fen rnbqkbnr\/pppppppp\/8\/8\/8\/8\/PPPPPPPP\/RNBQKBNR b /
    );
  });

  test('closing the panel stops asking the engine', async () => {
    await openAnalysis();
    user.click(analysisToggle());
    await settle(200);
    assert.equal(analysisToggle().getAttribute('aria-pressed'), 'false');
    const mark = engineLog.length;
    await settle(200);
    assert.deepEqual(commandsSince(mark), []);
  });
});

describe('Popeye analysis panel', () => {
  test('solves an imported fairy problem with the bundled engine', async () => {
    const problem = POPEYE_PROBLEMS.find(({ id }) => id === 'mach-chinese')!;
    await visit('/fairy-chess');
    user.upload(document.querySelector('input[type=file]')!, [
      new File([problem.source], 'chinese.inp')
    ]);
    await settle(100);
    user.click(analysisToggle());
    await waitFor(
      () => /1 solution/.test(panelText()),
      'the Popeye solution',
      20_000
    );
    assert.equal(engineLog[0], 'start /wasm/popeye/worker.js');
    assert.ok(panelText().startsWith('#2Popeye 4.103'), panelText());
    assert.match(
      panelText(),
      /1\.b2-b4 ! threat: 2\.Qb6-a5 # 1\.\.\.PAd4\*b4 2\.Qb6-a6 #$/
    );
    assert.ok(panelText().includes(problem.firstSolution));
  });
});
