import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { parseFEN, positionContext } from 'problemist/fairy';
import { DEFAULT_ANALYSIS_SETTINGS } from 'problemist/popeye';
import { type ComponentType, createElement as h } from 'react';

import type { BoardArrow } from '@/lib/engines/core/arrows';
import {
  DEFAULT_ANALYSIS_SETTINGS as STOCKFISH_SETTINGS,
  modelById
} from '@/lib/engines/stockfish/settings';
import type { BaseAnalysisProps } from '@/modules/analysis/components/panelProps';
import { PopeyeAnalysisPanel } from '@/modules/analysis/components/PopeyeAnalysisPanel';
import { StockfishAnalysisPanel } from '@/modules/analysis/components/StockfishAnalysisPanel';
import { createAnalysisTree } from '@/modules/analysis/tree/operations';
import { consumeStagedPositions } from '@/modules/latex/latexHandoff';

import { settle, waitFor } from '@tests/support/appHarness';
import {
  cleanup,
  downloads,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal } from '@tests/support/globals';
import { runPopeye } from '@tests/support/popeye';

const FEN = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';

class ScriptedWorker {
  static started: ScriptedWorker[] = [];
  readonly sent: unknown[] = [];
  port: MessagePort | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor() {
    ScriptedWorker.started.push(this);
  }

  postMessage(message: unknown, transfer: MessagePort[] = []) {
    this.sent.push(message);
    this.port ??= transfer[0] ?? null;
  }

  async say(...messages: unknown[]) {
    for (const data of messages) this.onmessage?.({ data });
    await settle();
  }

  terminate() {
    this.port?.close();
  }
}

let notices: unknown[] = [];
let arrows: readonly BoardArrow[] = [];

async function open(
  Panel: ComponentType<BaseAnalysisProps>,
  fen = FEN
): Promise<ScriptedWorker> {
  const props = {
    active: true,
    rulesEnabled: true,
    onRulesChange: () => {},
    fen,
    id: 'panel',
    onClose: () => {},
    closing: false,
    entering: false,
    onNotify: (...notice: unknown[]) => notices.push(notice),
    onPlay: () => {},
    onArrows: (next: readonly BoardArrow[]) => {
      arrows = next;
    },
    history: {
      tree: createAnalysisTree({
        board: parseFEN(fen),
        metadata: positionContext(fen)
      }),
      onSelect: () => {},
      onEdit: () => {},
      canRestore: false,
      onRestore: () => {}
    },
    pieceStyle: 'cburnett',
    lightSquare: '#fff',
    darkSquare: '#000',
    flipped: false
  } as unknown as BaseAnalysisProps;
  render(h(Panel, props));
  return waitFor(() => ScriptedWorker.started[0], 'the engine to start');
}

const button = (name: string) =>
  screen.getByRole('button', { name }) as unknown as HTMLButtonElement;
const progress = () =>
  screen.getByRole('progressbar').getAttribute('aria-valuenow');
const status = () => screen.getAllByRole('status')[0]!.textContent;
const enabled = (...names: string[]) =>
  names.map((name) => !button(name).disabled);

beforeEach(() => {
  notices = [];
  arrows = [];
  ScriptedWorker.started = [];
  localStorage.clear();
  stubGlobal('Worker', ScriptedWorker);
});
afterEach(async () => {
  cleanup();
  await settle();
  restoreStubs();
});

describe('Stockfish panel', () => {
  const ACTIONS = [
    'Download analysis as PGN',
    'Send analysis to LaTeX solution'
  ];

  test('follows an engine from its download to the result', async (t) => {
    let now = 1000;
    t.mock.method(performance, 'now', () => now);
    const timers = t.mock.method(globalThis, 'setInterval');
    const worker = await open(StockfishAnalysisPanel);
    assert.deepEqual([status(), progress()], ['Loading…', null]);
    now += 1000;
    worker.port!.postMessage({ percent: 0.5 });
    await waitFor(() => progress() === '50', 'the download');
    assert.equal(status(), 'Downloading engine · 50%');
    assert.deepEqual(enabled(...ACTIONS), [false, false]);

    await worker.say('uciok', 'readyok');
    assert.equal(progress(), '0');
    await waitFor(
      () => timers.mock.calls.some((call) => call.arguments[1] === 100),
      'the clock to start'
    );
    now += 2500;
    await worker.say('info depth 9 multipv 1 score cp 40 pv e2e4 e8e7');
    await waitFor(() => progress() === '25', 'the time used');
    assert.equal(status(), 'Depth 9 · 2.5 s');
    assert.deepEqual(enabled(...ACTIONS), [true, false]);
    assert.equal(
      document.querySelector('[data-analysis-evaluation]')?.textContent,
      '+0.4'
    );
    assert.deepEqual(
      arrows.map(({ from, to, tone }) => [from, to, tone]),
      [[[6, 4], [4, 4], 'hint']]
    );

    now += 60_000;
    await worker.say('bestmove e2e4');
    assert.equal(progress(), '100');
    assert.deepEqual(enabled(...ACTIONS), [true, true]);
    user.click(button('Send analysis to LaTeX solution'));
    assert.deepEqual(
      consumeStagedPositions().map(({ fen, caption }) => [fen, caption]),
      [[FEN, `${modelById(STOCKFISH_SETTINGS.model).label} · +0.4`]]
    );
  });

  test('the threat view answers for the opponent and cannot be exported', async () => {
    const worker = await open(
      StockfishAnalysisPanel,
      '4k3/8/8/8/8/8/3P4/4K3 w - - 0 1'
    );
    await worker.say('uciok', 'readyok', 'bestmove e2e4');
    const threat = () => button("Show the opponent's threat");
    assert.equal(threat().getAttribute('aria-pressed'), 'false');
    user.click(threat());
    await waitFor(() => status().startsWith('Threat · '), 'the threat');
    assert.equal(threat().getAttribute('aria-pressed'), 'true');
    const asked = () => worker.sent.filter((sent) => sent === 'isready').length;
    await waitFor(() => asked() === 2, 'the second question');
    await worker.say('readyok');
    assert.ok(
      worker.sent.includes('position fen 4k3/8/8/8/8/8/3P4/4K3 b - - 0 1')
    );
    assert.deepEqual(enabled('Send analysis to LaTeX solution'), [false]);
    user.click(threat());
    await settle();
    assert.equal(threat().getAttribute('aria-pressed'), 'false');
    assert.doesNotMatch(status(), /Threat/);
  });

  test('switched off, it stops and downloads the lines it has', async () => {
    downloads.splice(0);
    const worker = await open(
      StockfishAnalysisPanel,
      '4k3/8/8/8/8/8/6P1/4K3 w - - 0 1'
    );
    await worker.say(
      'uciok',
      'readyok',
      'info depth 9 multipv 1 score cp 40 pv g2g4 e8e7',
      'bestmove g2g4'
    );
    user.click(button('Download analysis as PGN'));
    await waitFor(() => downloads.length === 1, 'the file');
    assert.match(downloads[0]!.name, /\.pgn$/);
    assert.match(await downloads[0]!.blob!.text(), /g4 Ke7/);
    const power = () => screen.getByRole('switch', { name: 'Enable analysis' });
    assert.equal(power().getAttribute('aria-checked'), 'true');
    user.click(button("Show the opponent's threat"));
    await settle();
    user.click(power());
    await settle();
    assert.equal(power().getAttribute('aria-checked'), 'false');
    assert.equal(
      button("Show the opponent's threat").getAttribute('aria-pressed'),
      'false'
    );
  });

  test('no threat is offered while the king is in check', async () => {
    await open(StockfishAnalysisPanel, '4k3/8/8/8/8/8/8/K3R3 b - - 0 1');
    assert.deepEqual(enabled("Show the opponent's threat"), [false]);
  });

  test('a broken engine offers another try and shows no lines', async () => {
    const worker = await open(
      StockfishAnalysisPanel,
      '4k3/8/8/8/8/8/5P2/4K3 w - - 0 1'
    );
    assert.notEqual(screen.queryByText('Searching…'), null);
    worker.onerror!(new Event('error'));
    await settle();
    assert.equal(status(), 'Check position');
    assert.equal(screen.queryByText('Searching…'), null);
    assert.deepEqual(enabled('Send analysis to LaTeX solution'), [false]);
    const before = ScriptedWorker.started.length;
    user.click(screen.getByRole('button', { name: /try again|retry/i }));
    await waitFor(() => ScriptedWorker.started.length > before, 'a new engine');
  });
});

describe('Popeye panel', () => {
  const PROBLEM =
    'BeginProblem\nStipulation #1\nPieces White Kf6 Qg6 Black Kh8\nEndProblem';
  const ACTIONS = [
    'Download solutions as text',
    'Send analysis to LaTeX solution'
  ];

  test('waits, tells when nothing was found and when more may exist', async () => {
    const worker = await open(PopeyeAnalysisPanel, PROBLEM);
    await worker.say({ type: 'ready' });
    await waitFor(() => worker.sent.length === 1, 'the question');
    assert.notEqual(screen.queryByText('Searching…'), null);
    assert.deepEqual(enabled(...ACTIONS), [false, false]);
    assert.notEqual(screen.queryByText('#1'), null);
    await worker.say(
      { type: 'output', text: '\nPartial solution\n', moves: [] },
      { type: 'done' }
    );
    await waitFor(() => screen.queryByText('No solutions found'), 'the end');
    assert.match(status(), /^0 solutions · /);
    assert.notEqual(
      screen.queryByText('Search limited. More solutions may exist.'),
      null
    );
    assert.deepEqual(enabled(...ACTIONS), [true, false]);
    assert.deepEqual(arrows, []);
  });

  test('draws the first move of every solution', async () => {
    const problem = PROBLEM.replace('Kf6', 'Kh6');
    const worker = await open(PopeyeAnalysisPanel, problem);
    await worker.say({ type: 'ready' });
    await waitFor(() => worker.sent.length === 1, 'the question');
    const { output, moves } = await runPopeye(problem);
    await worker.say({ type: 'output', text: output, moves }, { type: 'done' });
    await waitFor(() => arrows.length > 0, 'the arrows');
    assert.deepEqual(
      arrows.map(({ from, to }) => [from, to]),
      [
        [
          [2, 6],
          [1, 7]
        ],
        [
          [2, 6],
          [0, 4]
        ],
        [
          [2, 6],
          [1, 6]
        ]
      ]
    );
  });

  test('a rejected problem shows neither lines nor arrows', async () => {
    const problem = PROBLEM.replace('Kf6', 'Kh6').replace(
      'Pieces White',
      'Option setp tr\nPieces White'
    );
    const worker = await open(PopeyeAnalysisPanel, problem);
    await worker.say({ type: 'ready' });
    await waitFor(() => worker.sent.length === 1, 'the question');
    const { output, moves } = await runPopeye(problem);
    assert.match(output, /input-error:option not uniq/);
    assert.match(output, /1\.Qg6-g7 #/);
    await worker.say({ type: 'output', text: output, moves }, { type: 'done' });
    await waitFor(() => status() === 'Check problem', 'the rejection');
    assert.deepEqual(arrows, []);
    assert.equal(screen.queryByText('No solutions found'), null);
    assert.deepEqual(enabled(...ACTIONS), [true, false]);
  });

  test('shows how much of the time is used', async (t) => {
    let now = 1000;
    t.mock.method(performance, 'now', () => now);
    const worker = await open(
      PopeyeAnalysisPanel,
      PROBLEM.replace('Kf6', 'Kf7')
    );
    await waitFor(() => status() === 'Loading…', 'the loading state');
    assert.equal(progress(), null);
    await worker.say({ type: 'ready' });
    await waitFor(() => worker.sent.length === 1, 'the question');
    await waitFor(() => status().startsWith('Searching'), 'the search');
    await settle(150);
    now += DEFAULT_ANALYSIS_SETTINGS.seconds * 500;
    await settle(150);
    assert.equal(progress(), '50');
    now += DEFAULT_ANALYSIS_SETTINGS.seconds * 2000;
    await waitFor(() => progress() === '100', 'the full time');
  });

  test('its threats button changes the search', async () => {
    await open(PopeyeAnalysisPanel, PROBLEM.replace('Qg6', 'Qg5'));
    const threats = () => button('Include threats');
    const before = threats().getAttribute('aria-pressed');
    user.click(threats());
    await settle();
    assert.notEqual(threats().getAttribute('aria-pressed'), before);
    const asked = () =>
      JSON.stringify(ScriptedWorker.started.flatMap(({ sent }) => sent));
    for (let turn = 0; turn < 40 && !/NoThreat/.test(asked()); turn++)
      for (const worker of ScriptedWorker.started)
        await worker.say({ type: 'ready' });
    assert.match(asked(), /NoThreat/);
  });
});
