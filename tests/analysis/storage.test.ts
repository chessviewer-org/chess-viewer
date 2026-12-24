import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { parseFEN, positionContext } from 'problemist/fairy';
import { positionFromFen } from 'problemist/rules';

import { type PreviewMove } from '@/lib/engines/core/types';
import { searchLine } from '@/lib/engines/stockfish/output';
import { stateFingerprint } from '@/lib/utils/stateFingerprint';
import { moveAt, moveTokens } from '@/modules/analysis/preview/lines';
import {
  clearEvaluations,
  evaluationBytes,
  EvaluationStore
} from '@/modules/analysis/session/evaluationStore';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree,
  selectAnalysisNode
} from '@/modules/analysis/tree/operations';
import { restoreAnalysisTree } from '@/modules/analysis/tree/storage';

import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

import './analysisFixtures';

describe('analysis storage', () => {
  const position = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });

  const continued = () =>
    appendAnalysisPosition(
      createAnalysisTree(position(STARTING_FEN)),
      position('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1')
    );

  test('serialized history restores the start selection without forgetting its continuation', () => {
    const tree = selectAnalysisNode(continued(), 0);
    const restored = restoreAnalysisTree(JSON.parse(JSON.stringify(tree)));
    assert.deepEqual(restored, tree);
    assert.equal(
      analysisNodeFen(restored.nodes[restored.nodes[0]!.children[0]!]!),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
  });

  test('serialized history restores the last selection and annotations', () => {
    const tree = continued();
    tree.nodes[1]!.annotation = '!';
    assert.deepEqual(
      restoreAnalysisTree(JSON.parse(JSON.stringify(tree))),
      tree
    );
  });

  test('incomplete, cyclic and invalid board snapshots are rejected', () => {
    for (const corrupt of [
      null,
      {},
      { ...continued(), current: 99 },
      { ...continued(), nextId: 1 }
    ])
      assert.equal(restoreAnalysisTree(corrupt), null);
    const dangling = continued();
    dangling.nodes[1]!.parent = 99;
    assert.equal(restoreAnalysisTree(dangling), null);
    const cycle = continued();
    cycle.nodes[1]!.children.push(0);
    assert.equal(restoreAnalysisTree(cycle), null);
    const invalid = continued();
    invalid.nodes[1]!.position.board.pop();
    assert.equal(restoreAnalysisTree(invalid), null);
  });

  type Damage = { path: string[]; value: unknown };
  const damaged = ({ path, value }: Damage): unknown => {
    const tree: unknown = JSON.parse(JSON.stringify(continued()));
    const parent = path
      .slice(0, -1)
      .reduce(
        (part, key) => (part as Record<string, unknown>)[key],
        tree
      ) as Record<string, unknown>;
    parent[path.at(-1)!] = value;
    return tree;
  };
  for (const [name, path, value] of [
    ['a fractional selection', ['current'], 0.5],
    ['a selection that is gone', ['current'], 9],
    ['a missing counter', ['nextId'], null],
    ['a counter behind its moves', ['nextId'], 1],
    ['a start with a parent', ['nodes', '0', 'parent'], 1],
    ['a move under another number', ['nodes', '1', 'id'], 5],
    ['children that are not a list', ['nodes', '1', 'children'], {}],
    ['a child that is gone', ['nodes', '0', 'children'], [1, 2]],
    ['a move nobody leads to', ['nodes', '0', 'children'], []],
    ['a move that forgot its parent', ['nodes', '1', 'parent'], null],
    ['an unknown kind', ['nodes', '1', 'note', 'kind'], 'other'],
    ['a text that is not text', ['nodes', '1', 'note', 'text'], 3],
    ['a missing description', ['nodes', '1', 'note', 'description'], null],
    ['an unknown annotation', ['nodes', '1', 'annotation'], '???'],
    ['a preferred move that is gone', ['preferred', '0'], 7],
    [
      'missing metadata',
      ['nodes', '1', 'position', 'metadata', 'fenMetadata'],
      null
    ],
    ['a short board', ['nodes', '1', 'position', 'board'], [[]]],
    ['a short rank', ['nodes', '1', 'position', 'board', '3'], ['']],
    ['a rank that is not a list', ['nodes', '1', 'position', 'board', '3'], ''],
    [
      'a cell that is not text',
      ['nodes', '1', 'position', 'board', '3', '3'],
      1
    ]
  ] as [string, string[], unknown][])
    test(`a saved history with ${name} is refused`, () => {
      assert.equal(restoreAnalysisTree(damaged({ path, value })), null);
    });
});

describe('solution move previews', () => {
  const position = positionFromFen(parseFEN(STARTING_FEN), STARTING_FEN);

  const line = (multipv: number, cp: number, pv: string[]) =>
    searchLine(position, 1, { multipv, cp, pv, depth: 10 });

  test('a preview follows its line and ply when the engine replaces and reorders results', () => {
    const location = { solutionId: 2, moveIndex: 1 };
    const first = line(2, 30, ['e2e4', 'e7e5']);
    const next = line(2, -125, ['d2d4', 'g8f6']);
    const other = line(1, 50, ['c2c4', 'e7e5']);
    assert.equal(moveAt([first, other], location), first.moves[1]);
    assert.equal(moveAt([other, next], location), next.moves[1]);
    assert.equal(moveAt([other, next], location)?.text, 'Nf6');
    assert.notDeepEqual(first.moves[1]?.board, next.moves[1]?.board);
  });

  test('move tokens keep a key only while everything before them is unchanged', () => {
    const tokens = (text: string, sans: string[]) =>
      moveTokens(
        text,
        sans.map((san) => ({ text: san }) as PreviewMove)
      );
    const first = tokens('1. e4 e5 2. Nf3 Nc6', ['e4', 'e5', 'Nf3', 'Nc6']);
    const sameStart = tokens('1. e4 e5 2. Bc4 Bc5', ['e4', 'e5', 'Bc4', 'Bc5']);
    const changedStart = tokens('1. d4 e5 2. Nf3 Nc6', [
      'd4',
      'e5',
      'Nf3',
      'Nc6'
    ]);
    const keys = (parts: ReturnType<typeof tokens>) => parts.map((p) => p.key);

    assert.deepStrictEqual(
      first.map((p) => [p.text, p.moveIndex]),
      [
        ['1. ', undefined],
        ['e4', 0],
        [' ', undefined],
        ['e5', 1],
        [' 2. ', undefined],
        ['Nf3', 2],
        [' ', undefined],
        ['Nc6', 3]
      ]
    );
    assert.equal(
      new Set(keys(first)).size,
      first.length,
      'keys must be unique'
    );
    assert.deepStrictEqual(
      keys(sameStart).slice(0, 5),
      keys(first).slice(0, 5)
    );
    assert.deepStrictEqual(
      keys(sameStart)
        .slice(5)
        .filter((key) => keys(first).includes(key)),
      []
    );
    assert.deepStrictEqual(keys(changedStart)[0], keys(first)[0]);
    assert.deepStrictEqual(
      keys(changedStart)
        .slice(1)
        .filter((key) => keys(first).includes(key)),
      []
    );
    assert.equal(
      tokens('1. e4 e5 +0.3', ['e4', 'e5']).at(-1)?.key,
      'tail:1. e4 e5 +0.3'
    );
    assert.equal(first.map((p) => p.text).join(''), '1. e4 e5 2. Nf3 Nc6');
  });

  test('variation previews resolve within the owning solution and disappear when removed', () => {
    const first = line(1, 30, ['e2e4', 'e7e5']);
    const variation = line(2, 20, ['d2d4', 'g8f6']);
    first.variations = [{ id: 7, text: variation.key, moves: variation.moves }];
    const location = { solutionId: 1, variationId: 7, moveIndex: 1 };
    assert.equal(moveAt([first], location), variation.moves[1]);
    assert.equal(moveAt([first], { ...location, variationId: 8 }), undefined);
    assert.equal(moveAt([first], { ...location, moveIndex: 5 }), undefined);
    assert.equal(moveAt([], location), undefined);
  });
});

describe('evaluation resume across a reload', () => {
  afterEach(restoreStubs);

  interface Probe {
    status: 'running' | 'complete' | 'stopped';
    message: string;
    marker: string;
  }

  function installEvaluationDb() {
    const rows = new Map<string, { id: string; engine: string }>();
    const request = <T>(result: T) => {
      const pending = {
        result,
        onsuccess: null as (() => void) | null,
        onupgradeneeded: null as (() => void) | null
      };
      queueMicrotask(() => {
        pending.onupgradeneeded?.();
        pending.onsuccess?.();
      });
      return pending;
    };
    const objectStore = {
      put: (row: { id: string; engine: string }) => rows.set(row.id, row),
      delete: (id: string) => rows.delete(id),
      clear: () => rows.clear(),
      getAll: () => request([...rows.values()]),
      index: () => ({
        getAll: (engine: string) =>
          request([...rows.values()].filter((row) => row.engine === engine))
      })
    };
    const db = {
      createObjectStore: () => ({ createIndex: () => {} }),
      transaction: () => {
        const transaction = {
          objectStore: () => objectStore,
          oncomplete: null as (() => void) | null
        };
        setTimeout(() => transaction.oncomplete?.(), 0);
        return transaction;
      }
    };
    stubGlobal('indexedDB', { open: () => request(db) });
  }

  const restore = (value: unknown) =>
    value && typeof value === 'object' && 'marker' in value
      ? (value as Probe)
      : null;

  test('the visible state is readable at once, keeps the snapshot valid and can be cleared', async () => {
    installEvaluationDb();
    const session = stubGlobal('sessionStorage', memoryStorage());
    stubGlobal('localStorage', memoryStorage());
    const RESUME = 'cv_analysis_resume:probe';
    const open = () => new EvaluationStore<Probe>('probe', restore, () => true);
    const before = stateFingerprint();

    const page = open();
    page.record('pos', { status: 'running', message: '', marker: 'live' });
    assert.equal(session.getItem(RESUME), null);
    page.flush();
    await new Promise((settle) => setTimeout(settle, 5));
    assert.equal(stateFingerprint(), before);
    assert.deepStrictEqual(JSON.parse(session.getItem(RESUME) ?? 'null'), {
      key: 'pos',
      state: {
        status: 'stopped',
        message:
          'The previous search was interrupted. Its result is incomplete; the engine continues from here.',
        marker: 'live'
      }
    });

    const newer: Probe = { status: 'complete', message: '', marker: 'newer' };
    session.setItem(RESUME, JSON.stringify({ key: 'pos', state: newer }));
    assert.deepStrictEqual((await open().load()).get('pos'), newer);

    session.setItem(RESUME, '{not json');
    assert.equal((await open().load()).get('pos')?.marker, 'live');

    session.setItem(RESUME, JSON.stringify({ key: 'other', state: null }));
    assert.equal((await open().load()).has('other'), false);

    session.setItem(RESUME, JSON.stringify({ key: 7, state: newer }));
    assert.deepStrictEqual([...(await open().load()).keys()], ['pos']);

    assert.ok((await evaluationBytes()) > 0);
    await clearEvaluations();
    assert.equal(session.getItem(RESUME), null);
    assert.equal((await open().load()).size, 0);
    assert.equal(await evaluationBytes(), 0);
  });
});
