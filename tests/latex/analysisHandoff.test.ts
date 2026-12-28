import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { parseFEN } from 'problemist/fairy';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import type { SolutionLine } from '@/lib/engines/core/types';
import { logger } from '@/lib/platform/logger';
import { stockfishSolution } from '@/modules/analysis/latexSolution';
import {
  consumeStagedPositions,
  LATEX_HANDOFF_KEY,
  stageLatexPositions
} from '@/modules/latex/latexHandoff';
import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import {
  readProject,
  storeProject
} from '@/modules/latex/project/projectLibrary';
import { LATEX_STORAGE_KEY } from '@/modules/latex/project/projectModel';
import { useLatexProject } from '@/views/latex/hooks/useLatexProject';
import { useStudioView } from '@/views/latex/hooks/useStudioView';
import { buildLatex } from '@/views/latex/utils/latexBuild';
import { importIncoming } from '@/views/latex/utils/projectMerge';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';
import { session, storage } from '@tests/support/pagesEnv';

beforeEach(() => {
  storage.clear();
  session.clear();
  installFakeIndexedDb();
  stubGlobal('sessionStorage', session);
});
afterEach(() => {
  restoreStubs();
  storage.clear();
  session.clear();
});
const line = (texts: string[], score?: string): SolutionLine => ({
  id: 1,
  key: 'line',
  moves: texts.map((text) => ({ text, board: parseFEN(STARTING_FEN) })),
  variations: [],
  ...(score ? { score } : {})
});

test('Stockfish solution numbers white and black continuations from their actual FEN', () => {
  assert.equal(
    stockfishSolution(STARTING_FEN, [line(['e4', 'e5', 'Nf3'], '+0.30')]),
    '[+0.30] 1. e4 e5 2. Nf3'
  );
  assert.equal(
    stockfishSolution('8/8/8/3k4/8/4K3/3Q4/8 b - - 0 25', [
      line(['Kd4', 'Qd3', 'Ke5'])
    ]),
    '25... Kd4 26. Qd3 Ke5'
  );
  assert.equal(
    stockfishSolution(STARTING_FEN, [line([]), line(['d4']), line(['e4'])]),
    '1. d4\n1. e4'
  );
});

test('engine handoff preserves the exact solution and consumes it once', () => {
  const item = {
    fen: STARTING_FEN,
    flipped: true,
    caption: 'Stockfish',
    solution: '[+0.30] 1. e4 e5'
  };
  assert.equal(stageLatexPositions([item]), true);
  assert.deepEqual(consumeStagedPositions(), [item]);
  assert.deepEqual(consumeStagedPositions(), []);
  stubProperty(session, 'setItem', () => {
    throw new Error('quota');
  });
  assert.equal(stageLatexPositions([item]), false);
});

test('a new engine analysis never overwrites an existing diagram or its solution', () => {
  const project = createDefaultProject();
  const old = createPosition(STARTING_FEN, {
    solution: 'My original solution',
    author: 'Author'
  });
  project.positions = [old];
  project.selectedId = old.id;
  const incoming = createPosition(STARTING_FEN, {
    solution: 'New engine line'
  });
  const result = importIncoming(project, [incoming]);
  assert.deepEqual(result.positions, [old, incoming]);
  assert.equal(result.selectedId, incoming.id);
  assert.equal(
    importIncoming(result, [
      createPosition(STARTING_FEN, { solution: incoming.solution })
    ]).positions.length,
    2
  );
});

test('importing an engine solution builds real LaTeX and is one reversible edit', async () => {
  stageLatexPositions([
    { fen: STARTING_FEN, solution: '1. e4 e5', caption: 'Engine result' }
  ]);
  const h = renderHook(() => useLatexProject(true));
  await actAsync(async () => {
    await readProject(h.current.project.id);
  });
  assert.equal(h.current.project.positions[0]!.solution, '1. e4 e5');
  assert.match(h.current.build!.code, /1\. e4 e5/);
  assert.equal(session.getItem(LATEX_HANDOFF_KEY), null);
  actSync(() => h.current.actions.undo());
  assert.equal(h.current.project.positions.length, 0);
  actSync(() => h.current.actions.redo());
  assert.equal(h.current.project.positions[0]!.solution, '1. e4 e5');
  h.unmount();
});

test('a full project remains in the library when incoming analysis opens a fresh project', async () => {
  const original = createDefaultProject();
  original.positions = Array.from({ length: LATEX_MAX_POSITIONS }, () =>
    createPosition(STARTING_FEN)
  );
  original.selectedId = original.positions[0]!.id;
  storage.setItem(LATEX_STORAGE_KEY, JSON.stringify(original));
  stageLatexPositions([{ fen: STARTING_FEN, solution: 'New solution' }]);
  const h = renderHook(() => useLatexProject(true));
  assert.notEqual(h.current.project.id, original.id);
  assert.equal(h.current.project.positions.length, 1);
  assert.equal(h.current.project.positions[0]!.solution, 'New solution');
  assert.equal(h.current.canUndo, false);
  await actAsync(async () => {
    assert.deepEqual(
      (await readProject(original.id))!.positions,
      original.positions
    );
  });
  h.unmount();
});

test('analysis lines starting with brackets remain text while board row spacing stays intact', () => {
  for (const latexPackage of ['skak', 'chessboard', 'diagram'] as const) {
    const project = createDefaultProject();
    project.settings.latexPackage = latexPackage;
    project.positions = [
      createPosition(STARTING_FEN, {
        solution: '[+1] 1. e4\n[#2] continuation\n   [note] text'
      })
    ];
    const code = buildLatex(project).code;
    assert.ok(code.includes('\\\\{} [\\#2]'));
    assert.ok(code.includes('\\\\{}    [note]'));
    assert.ok(!code.includes('\\\\ [\\#2]'));
    if (latexPackage !== 'diagram') assert.ok(code.includes('\\\\[2pt]'));
  }
});

test('analysis import waits for an archived project when the cache contains only its id', async () => {
  const original = createDefaultProject();
  original.positions = [
    createPosition(STARTING_FEN, {
      author: 'Original author',
      solution: 'Original solution'
    })
  ];
  original.selectedId = original.positions[0]!.id;
  original.settings.title = 'Original collection';
  await storeProject(original);
  storage.setItem(
    LATEX_STORAGE_KEY,
    JSON.stringify({ id: original.id, version: original.version })
  );
  stageLatexPositions([
    { fen: STARTING_FEN, solution: 'New engine line', caption: 'Stockfish' }
  ]);
  const h = renderHook(() => useLatexProject(true));
  try {
    await actAsync(async () => {
      await readProject(original.id);
    });
    assert.equal(h.current.project.id, original.id);
    assert.equal(h.current.project.positions.length, 2);
    assert.equal(h.current.project.settings.title, 'Original collection');
    assert.deepEqual(h.current.project.positions[0], original.positions[0]);
    assert.equal(h.current.project.positions[1]!.solution, 'New engine line');
    actSync(() => h.current.actions.undo());
    assert.deepEqual(h.current.project.positions, original.positions);
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project.positions.length, 2);
  } finally {
    h.unmount();
  }
});

test('an incoming analysis opens the diagram editor instead of the previously saved Export tab', () => {
  session.setItem(
    'cv_latex_view',
    JSON.stringify({
      tab: 'export',
      editing: false,
      preview: { mode: 'code', pages: { preview: 2, code: 4 } }
    })
  );
  stageLatexPositions([{ fen: STARTING_FEN, solution: '1. e4 e5' }]);
  const h = renderHook(useStudioView);
  try {
    assert.equal(h.current.view.tab, 'diagrams');
    assert.equal(h.current.view.editing, true);
    assert.ok(session.getItem(LATEX_HANDOFF_KEY));
  } finally {
    h.unmount();
  }
});

test('leaving during archive restoration keeps the analysis staged for the next visit', async () => {
  const original = createDefaultProject();
  original.positions = [createPosition(STARTING_FEN, { solution: 'Original' })];
  original.selectedId = original.positions[0]!.id;
  await storeProject(original);
  storage.setItem(
    LATEX_STORAGE_KEY,
    JSON.stringify({ id: original.id, version: original.version })
  );
  stageLatexPositions([{ fen: STARTING_FEN, solution: 'Incoming' }]);
  const h = renderHook(() => useLatexProject(true));
  h.unmount();
  await readProject(original.id);
  assert.ok(session.getItem(LATEX_HANDOFF_KEY));
  assert.deepEqual(await readProject(original.id), original);
  const next = renderHook(() => useLatexProject(true));
  try {
    await actAsync(async () => {
      await readProject(original.id);
    });
    assert.deepEqual(
      next.current.project.positions.map((p) => p.solution),
      ['Original', 'Incoming']
    );
    assert.equal(session.getItem(LATEX_HANDOFF_KEY), null);
  } finally {
    next.unmount();
  }
});

test('a failed archive read imports into a separate project without overwriting the archived id', async () => {
  const original = createDefaultProject();
  original.positions = [
    createPosition(STARTING_FEN, { solution: 'Archived solution' })
  ];
  original.selectedId = original.positions[0]!.id;
  await storeProject(original);
  storage.setItem(
    LATEX_STORAGE_KEY,
    JSON.stringify({ id: original.id, version: original.version })
  );
  stageLatexPositions([{ fen: STARTING_FEN, solution: 'Engine result' }]);
  const messages: unknown[][] = [];
  stubProperty(logger, 'error', (...args: unknown[]) => {
    messages.push(args);
  });
  const factory = globalThis.indexedDB;
  stubGlobal('indexedDB', {
    open() {
      throw new Error('Storage blocked');
    }
  });
  const h = renderHook(() => useLatexProject(true));
  try {
    await actAsync(async () => {
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
    assert.notEqual(h.current.project.id, original.id);
    assert.equal(h.current.project.positions[0]!.solution, 'Engine result');
    assert.equal(session.getItem(LATEX_HANDOFF_KEY), null);
    assert.equal(messages.length, 1);
    stubGlobal('indexedDB', factory);
    h.unmount();
    assert.deepEqual(await readProject(original.id), original);
    assert.equal(
      (await readProject(h.current.project.id))!.positions[0]!.solution,
      'Engine result'
    );
  } finally {
    h.unmount();
  }
});

test('the studio view is restored from the session and cleaned of invalid values', () => {
  const stored = {
    tab: 'document',
    editing: true,
    preview: { mode: 'code', pages: { preview: 2, code: 4 } }
  };
  session.setItem('cv_latex_view', JSON.stringify(stored));
  const restored = renderHook(useStudioView);
  assert.deepEqual(restored.current.view, stored);
  restored.unmount();
  session.setItem(
    'cv_latex_view',
    JSON.stringify({
      tab: 'other',
      editing: 'yes',
      preview: { mode: 'raw', pages: { preview: -1, code: 1.5 } }
    })
  );
  const cleaned = renderHook(useStudioView);
  assert.deepEqual(cleaned.current.view, {
    tab: 'diagrams',
    editing: false,
    preview: { mode: 'preview', pages: { preview: 0, code: 0 } }
  });
  cleaned.unmount();
  session.setItem(
    'cv_latex_view',
    JSON.stringify({ tab: 'export', preview: 'broken' })
  );
  const partial = renderHook(useStudioView);
  assert.deepEqual(partial.current.view.preview, {
    mode: 'preview',
    pages: { preview: 0, code: 0 }
  });
  assert.equal(partial.current.view.tab, 'export');
  partial.unmount();
});

test('changing the studio view is saved and resetting forgets it', () => {
  const h = renderHook(useStudioView);
  try {
    actSync(() => h.current.updateView({ tab: 'export' }));
    assert.equal(JSON.parse(session.getItem('cv_latex_view')!).tab, 'export');
    actSync(() => h.current.resetView());
    assert.equal(session.getItem('cv_latex_view'), null);
    assert.equal(h.current.view.tab, 'diagrams');
  } finally {
    h.unmount();
  }
});
