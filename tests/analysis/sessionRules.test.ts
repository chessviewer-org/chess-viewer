import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createEmptyBoard } from 'problemist';

import {
  EngineSession,
  type SessionState
} from '@/modules/analysis/session/controller';
import {
  popeyeEvaluations,
  restorePopeye,
  retainPopeye
} from '@/modules/analysis/session/popeye';
import {
  restoreStockfish,
  retainStockfish,
  stockfishEvaluations
} from '@/modules/analysis/session/stockfish';
import {
  appendAnalysisPosition,
  createAnalysisTree
} from '@/modules/analysis/tree/operations';
import { turnBefore } from '@/modules/analysis/tree/presentation';

import '@tests/support/domEnvironment';

const board = createEmptyBoard();
const base = { status: 'complete' as const, message: '', elapsedMs: 5 };
const move = {
  text: 'Ka1',
  board,
  intent: { from: 1, to: 2, capture: -1, via: -1, exchange: false }
};
const popeye = { ...base, output: 'text', moves: [move] };
const line = { id: 1, key: 'a', score: '+1', moves: [], variations: [] };
const stockfish = {
  ...base,
  score: '+1',
  depth: 12,
  nodes: 100,
  download: 0,
  lines: [line]
};
type Popeye = Parameters<typeof retainPopeye>[0];
type Stockfish = Parameters<typeof retainStockfish>[0];
const repeat = <T>(length: number, value: T): T[] =>
  Array.from({ length }, () => value);
const asPopeye = (value: object) => ({ ...popeye, ...value }) as Popeye;
const asStockfish = (value: object) =>
  ({ ...stockfish, ...value }) as unknown as Stockfish;

describe('what stays on screen while an engine starts again', () => {
  for (const status of ['loading', 'running'])
    test(`Popeye keeps its moves while ${status} without new ones`, () => {
      const incoming = asPopeye({ status, output: '', moves: [] });
      const kept = retainPopeye(asPopeye({}), incoming);
      assert.deepEqual(kept, { ...incoming, output: 'text', moves: [move] });
    });

  test('Popeye shows new moves, final answers and empty beginnings as they are', () => {
    for (const [previous, incoming] of [
      [asPopeye({}), asPopeye({ status: 'running', output: 'new' })],
      [asPopeye({}), asPopeye({ moves: [], output: '' })],
      [
        asPopeye({ moves: [], output: 'old' }),
        asPopeye({ status: 'running', moves: [], output: '' })
      ]
    ] as const)
      assert.equal(retainPopeye(previous, incoming), incoming);
  });

  test('Stockfish keeps the stronger result until the new one catches up', () => {
    const previous = asStockfish({ lines: [line, line] });
    const incoming = (value: object) =>
      asStockfish({ status: 'running', score: '-3', depth: 3, ...value });
    const kept = { score: '+1', depth: 12, nodes: 100, lines: [line, line] };
    for (const weaker of [
      incoming({ nodes: 99, lines: [line, line] }),
      incoming({ nodes: 200, lines: [line] })
    ])
      assert.deepEqual(retainStockfish(previous, weaker), {
        ...weaker,
        ...kept
      });
    for (const equal of [
      incoming({ nodes: 100, lines: [line, line] }),
      incoming({ status: 'error', nodes: 0, lines: [] })
    ])
      assert.equal(retainStockfish(previous, equal), equal);
    const empty = asStockfish({ lines: [], nodes: 500 });
    const first = incoming({ nodes: 1, lines: [] });
    assert.equal(retainStockfish(empty, first), first);
  });
});

describe('reading a saved analysis', () => {
  test('takes back exactly what was saved', () => {
    assert.deepEqual(restorePopeye(popeye), popeye);
    assert.deepEqual(restoreStockfish(stockfish), stockfish);
  });

  for (const [name, value] of [
    ['no output', { output: undefined }],
    ['moves that are not a list', { moves: 'none' }],
    ['a move without its squares', { moves: [{ text: 'Ka1', board }] }],
    ['more moves than allowed', { moves: repeat(4097, move) }],
    ['an unfinished state', { status: 'running' }]
  ] as const)
    test(`Popeye refuses ${name}`, () => {
      assert.equal(restorePopeye({ ...popeye, ...value }), null);
    });

  for (const [name, value] of [
    ['a missing score', { score: undefined }],
    ['a score that is too long', { score: 'x'.repeat(65) }],
    ['a depth that is not a number', { depth: '12' }],
    ['nodes that are not finite', { nodes: Infinity }],
    ['a broken download', { download: null }],
    ['lines that are not a list', { lines: {} }],
    ['a broken line', { lines: [{ ...line, moves: null }] }],
    ['more lines than allowed', { lines: repeat(65, line) }]
  ] as const)
    test(`Stockfish refuses ${name}`, () => {
      assert.equal(restoreStockfish({ ...stockfish, ...value }), null);
    });

  test('the largest allowed results are still read', () => {
    const moves = repeat(4096, move);
    assert.equal(restorePopeye({ ...popeye, moves })?.moves.length, 4096);
    const many = { score: 'x'.repeat(64), lines: repeat(64, line) };
    assert.equal(restoreStockfish({ ...stockfish, ...many })?.lines.length, 64);
  });
});

describe('which results are worth saving', () => {
  const isSaved = (
    store: { flush: () => void },
    record: (key: string) => void,
    name: string
  ) => {
    sessionStorage.clear();
    record(name);
    store.flush();
    return Array.from({ length: sessionStorage.length }, (_, index) =>
      sessionStorage.getItem(sessionStorage.key(index)!)
    ).some((text) => text!.startsWith(`{"key":"${name}"`));
  };

  for (const [name, value, saved] of [
    ['moves', { output: '' }, true],
    ['only text', { moves: [] }, true],
    ['nothing', { output: '', moves: [] }, false],
    ['an error', { status: 'error' }, false],
    ['just under 4 MB', { output: 'x'.repeat(4 * 1024 * 1024 - 1025) }, true],
    ['4 MB', { output: 'x'.repeat(4 * 1024 * 1024 - 1024) }, false]
  ] as const)
    test(`Popeye: ${name} is ${saved ? '' : 'not '}saved`, () => {
      assert.equal(
        isSaved(
          popeyeEvaluations,
          (key) => popeyeEvaluations.record(key, asPopeye(value)),
          name
        ),
        saved
      );
    });

  for (const [name, value, saved] of [
    ['a line', {}, true],
    ['no line', { lines: [] }, false],
    ['an error', { status: 'error' }, false]
  ] as const)
    test(`Stockfish: ${name} is ${saved ? '' : 'not '}saved`, () => {
      assert.equal(
        isSaved(
          stockfishEvaluations,
          (key) => stockfishEvaluations.record(key, asStockfish(value)),
          name
        ),
        saved
      );
    });
});

describe('one engine session', () => {
  const EMPTY: SessionState = { status: 'idle', message: '' };
  const session = () => {
    const created = new EngineSession<SessionState>(EMPTY, (_, next) => next);
    created.select('a');
    return created;
  };

  test('ignores output that nobody asked for', () => {
    const created = session();
    assert.equal(created.receive({ status: 'running', message: '' }), null);
    assert.equal(created.state, EMPTY);
  });

  test('begins from what it knew and remembers that it is loading', () => {
    const created = session();
    created.fail('broken');
    assert.deepEqual(created.begin(), { status: 'loading', message: '' });
    assert.deepEqual(created.state, { status: 'loading', message: '' });
  });

  test('a finished or failed search takes nothing more', () => {
    for (const end of [
      (it: ReturnType<typeof session>) =>
        it.receive({ status: 'complete', message: '' }),
      (it: ReturnType<typeof session>) => it.fail('broken')
    ]) {
      const created = session();
      created.begin();
      end(created);
      const ended = created.state;
      assert.equal(created.receive({ status: 'running', message: 'x' }), null);
      assert.equal(created.state, ended);
    }
  });

  test('leaving a position stops its search and keeps it as stopped', () => {
    const created = session();
    created.begin();
    created.select('b');
    assert.equal(created.receive({ status: 'running', message: '' }), null);
    assert.equal(created.state, EMPTY);
    assert.deepEqual(created.select('a'), { status: 'stopped', message: '' });
  });
});

describe('numbering moves that carry no position', () => {
  const node = (fen: string, count: number) => {
    const snapshot = { board, metadata: { fenMetadata: fen } };
    let tree = createAnalysisTree(snapshot);
    for (let index = 0; index < count; index++) {
      const next = createEmptyBoard();
      next[0]![index] = 'K';
      tree = appendAnalysisPosition(
        tree,
        { ...snapshot, board: next },
        {
          kind: 'move',
          text: `m${index}`,
          description: `m${index}`,
          move: { text: `m${index}`, board: next }
        }
      );
    }
    return turnBefore(tree, tree.nodes[tree.current]!);
  };

  for (const [fen, count, slot, number] of [
    ['w - - 0 1', 1, 'first', 1],
    ['w - - 0 1', 2, 'second', 1],
    ['w - - 0 1', 3, 'first', 2],
    ['b - - 0 7', 1, 'second', 7],
    ['b - - 0 7', 2, 'first', 8],
    ['b - - 0 7', 5, 'second', 9],
    ['w', 2, 'second', 1]
  ] as const)
    test(`move ${count} after "${fen}" is the ${slot} of number ${number}`, () => {
      assert.deepEqual(node(fen, count), { slot, number });
    });
});
