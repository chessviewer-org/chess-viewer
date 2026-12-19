import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';
import { LATEX_MAX_POSITIONS } from '@chessviewer-org/chess-viewer';

import { LATEX_HANDOFF_KEY } from '@/modules/latex/latexHandoff';
import {
  listProjects,
  readProject
} from '@/modules/latex/project/projectLibrary';
import { useLatexProject } from '@/views/latex/hooks/useLatexProject';
import {
  DEFAULT_SETTINGS,
  LATEX_STORAGE_KEY,
  type LatexProject
} from '@/views/latex/utils/latexProject';
import {
  createDefaultProject,
  createPosition
} from '@/views/latex/utils/latexProject';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs } from '@tests/support/globals';
import { OTHER, POPEYE, START, THIRD } from '@tests/support/pageFixtures';
import { session, storage } from '@tests/support/pagesEnv';

describe('latex project hook', () => {
  beforeEach(() => {
    installFakeIndexedDb();
  });

  afterEach(() => {
    restoreStubs();
    storage.clear();
    session.clear();
  });

  const mount = (build = false) =>
    renderHook((p: { build: boolean }) => useLatexProject(p.build), { build });
  const fens = (h: { current: { project: LatexProject } }) =>
    h.current.project.positions.map((p) => p.fen);
  const lines = [START, OTHER, THIRD].join('\n');

  test('starts from an empty project with nothing to undo', () => {
    const h = mount();
    const state = h.current;
    assert.deepEqual(fens(h), []);
    assert.deepEqual(state.project.settings, DEFAULT_SETTINGS);
    assert.equal(state.project.selectedId, '');
    assert.equal(state.build, null);
    assert.equal(state.invalidCount, 0);
    assert.equal(state.isFull, false);
    assert.equal(state.canUndo, false);
    h.unmount();
  });

  test('restores a stored project and sanitises it', () => {
    const stored = createDefaultProject();
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        ...stored,
        positions: [{ ...stored.positions[0], fen: OTHER }],
        settings: { ...stored.settings, columns: 99, title: 'Kept' }
      })
    );
    const h = mount();
    assert.deepEqual(fens(h), [OTHER]);
    assert.equal(h.current.project.settings.title, 'Kept');
    assert.equal(h.current.project.settings.columns, DEFAULT_SETTINGS.columns);
    h.unmount();
  });

  test('keeps imported starting-position diagrams when assigning a project id', () => {
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        positions: [{ id: 'old', fen: START }],
        selectedId: 'old',
        settings: { ...DEFAULT_SETTINGS, columns: 3 }
      })
    );
    const h = mount();
    assert.deepEqual(fens(h), [START]);
    assert.equal(h.current.project.selectedId, 'old');
    assert.equal(h.current.project.settings.columns, 3);
    const saved = JSON.parse(storage.getItem(LATEX_STORAGE_KEY) ?? '{}');
    assert.equal(saved.id, h.current.project.id);
    h.unmount();
  });

  test('keeps a starting-position diagram the user added to a saved project', () => {
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        ...createDefaultProject(),
        id: 'saved',
        positions: [{ id: 'mine', fen: START }],
        selectedId: 'mine'
      })
    );
    const h = mount();
    assert.deepEqual(fens(h), [START]);
    assert.equal(h.current.project.id, 'saved');
    h.unmount();
  });

  test('builds code only while building is enabled', () => {
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({ ...createDefaultProject(), positions: [{ fen: OTHER }] })
    );
    const h = renderHook((p: { build: boolean }) => useLatexProject(p.build), {
      build: true
    });
    assert.equal(typeof h.current.build?.code, 'string');
    assert.equal(h.current.build?.error, null);
    h.rerender({ build: false });
    assert.equal(h.current.build, null);
    h.unmount();
  });

  test('forces the diagram package when a fairy position is present', () => {
    const stored = createDefaultProject();
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        ...stored,
        positions: [{ ...stored.positions[0], fen: POPEYE }],
        settings: { ...stored.settings, latexPackage: 'chessboard' }
      })
    );
    const h = mount();
    assert.equal(h.current.project.settings.latexPackage, 'diagram');
    h.unmount();
  });

  test('imports positions staged by another page and consumes them', async () => {
    session.setItem(
      LATEX_HANDOFF_KEY,
      JSON.stringify([
        { fen: OTHER, flipped: true, caption: 'cap' },
        { fen: 'junk' },
        42
      ])
    );
    const h = mount();
    await actAsync(async () => {
      await readProject(h.current.project.id);
    });
    assert.deepEqual(fens(h), [OTHER]);
    assert.equal(h.current.project.positions[0]!.flipped, true);
    assert.equal(h.current.project.positions[0]!.caption, 'cap');
    assert.equal(session.getItem(LATEX_HANDOFF_KEY), null);
    h.unmount();
  });

  test('addFromText fills an empty project, then addFen appends and selects', () => {
    const h = mount();
    let count = -1;
    actSync(() => {
      count = h.current.actions.addFromText(
        `${OTHER}|Loyd|Source|#2\nnonsense`
      );
    });
    assert.equal(count, 1);
    const [only] = h.current.project.positions;
    assert.deepEqual(
      [only!.fen, only!.author, only!.source, only!.stipulation],
      [OTHER, 'Loyd', 'Source', '#2']
    );
    actSync(() => h.current.actions.addFen(THIRD));
    assert.deepEqual(fens(h), [OTHER, THIRD]);
    assert.equal(
      h.current.project.selectedId,
      h.current.project.positions[1]!.id
    );
    actSync(() => {
      count = h.current.actions.addFromText('nothing usable');
    });
    assert.equal(count, 0);
    assert.deepEqual(fens(h), [OTHER, THIRD]);
    h.unmount();
  });

  test('addFens skips known positions and counts what it was given', () => {
    const h = mount();
    let count = -1;
    actSync(() => {
      count = h.current.actions.addFens([OTHER, OTHER]);
    });
    assert.equal(count, 2);
    assert.deepEqual(fens(h), [OTHER, OTHER]);
    actSync(() => {
      count = h.current.actions.addFens([OTHER]);
    });
    assert.equal(count, 1);
    assert.deepEqual(fens(h), [OTHER, OTHER]);
    actSync(() => {
      count = h.current.actions.addFens([]);
    });
    assert.equal(count, 0);
    h.unmount();
  });

  test('counts positions whose fen cannot be used', () => {
    const h = mount();
    actSync(() => h.current.actions.addFen('junk'));
    assert.equal(h.current.invalidCount, 1);
    actSync(() => h.current.actions.addFen(OTHER));
    assert.equal(h.current.invalidCount, 1);
    h.unmount();
  });

  test('removal, import and their Redo steps restore the complete project', () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    const before = h.current.project;
    actSync(() => h.current.actions.remove(before.positions[1]!.id));
    assert.deepEqual(fens(h), [START, THIRD]);
    assert.equal(h.current.canUndo, true);
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, before);
    assert.equal(h.current.canUndo, true);
    assert.equal(h.current.canRedo, true);
    actSync(() => h.current.actions.undo());
    assert.deepEqual(fens(h), []);
    assert.equal(h.current.canUndo, false);
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, before);
    actSync(() => h.current.actions.redo());
    assert.deepEqual(fens(h), [START, THIRD]);
    assert.equal(h.current.canRedo, false);
    h.unmount();
  });

  test('removing an unknown position leaves nothing to undo', () => {
    const h = mount();
    actSync(() => h.current.actions.remove('missing'));
    assert.equal(h.current.canUndo, false);
    h.unmount();
  });

  test('Undo reverses later edits in order and Redo restores their exact results', () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    const original = h.current.project;
    const [first, removed] = original.positions;
    actSync(() => h.current.actions.remove(removed!.id));
    actSync(() =>
      h.current.actions.updatePosition(first!.id, { author: 'Edited author' })
    );
    actSync(() =>
      h.current.actions.updateSettings({ title: 'Edited collection' })
    );
    actSync(() => h.current.actions.addFen(OTHER));
    const edited = h.current.project;
    for (let index = 0; index < 4; index++)
      actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, original);
    for (let index = 0; index < 4; index++)
      actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, edited);
    assert.equal(h.current.project.positions[0]!.author, 'Edited author');
    assert.equal(h.current.project.settings.title, 'Edited collection');
    assert.deepEqual(fens(h), [START, THIRD, OTHER]);
    h.unmount();
  });

  test('Undo and Redo preserve the 100-diagram limit', () => {
    const h = mount();
    actSync(
      () =>
        void h.current.actions.addFromText(Array(100).fill(OTHER).join('\n'))
    );
    const full = h.current.project;
    actSync(() => h.current.actions.remove(full.positions[0]!.id));
    const removed = h.current.project;
    actSync(() => h.current.actions.addFen(THIRD));
    const added = h.current.project;
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, removed);
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, full);
    actSync(() => h.current.actions.redo());
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, added);
    assert.equal(h.current.project.positions.length, 100);
    h.unmount();
  });

  test('New keeps the previous project in the library and opens an empty one', async () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    actSync(() => h.current.actions.remove(h.current.project.positions[2]!.id));
    const before = h.current.project;
    actSync(() => h.current.actions.newProject());
    assert.deepEqual(fens(h), []);
    assert.equal(h.current.project.selectedId, '');
    assert.notEqual(h.current.project.id, before.id);
    assert.equal(h.current.canUndo, false);
    const library = await listProjects();
    assert.deepEqual(
      library.map(({ id, project }) => [
        id,
        project.positions.map((p) => p.fen)
      ]),
      [[before.id, [START, OTHER]]]
    );
    actSync(() => h.current.actions.openProject(library[0]!.project));
    assert.deepEqual(fens(h), [START, OTHER]);
    assert.equal(h.current.project.id, before.id);
    assert.equal(h.current.canUndo, false);
    h.unmount();
  });

  test('editing actions change the project and create undo steps', () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    const [a, b, c] = h.current.project.positions;
    actSync(() => h.current.actions.select(b!.id));
    assert.equal(h.current.project.selectedId, b!.id);
    actSync(() => h.current.actions.move(c!.id, -1));
    assert.deepEqual(
      h.current.project.positions.map((p) => p.id),
      [a!.id, c!.id, b!.id]
    );
    actSync(() =>
      h.current.actions.updatePosition(a!.id, { caption: 'first' })
    );
    actSync(() => h.current.actions.updateSettings({ title: 'Book' }));
    actSync(() => h.current.actions.applyToAll({ author: 'All' }));
    actSync(() => h.current.actions.duplicate(a!.id));
    const { positions, settings } = h.current.project;
    assert.equal(settings.title, 'Book');
    assert.deepEqual(
      positions.map((p) => [p.fen, p.caption, p.author]),
      [
        [START, 'first', 'All'],
        [START, 'first', 'All'],
        [THIRD, '', 'All'],
        [OTHER, '', 'All']
      ]
    );
    assert.equal(h.current.canUndo, true);
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project.positions.length, 3);
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project.positions.length, 4);
    h.unmount();
  });

  test('reports a full project and refuses further additions', () => {
    const h = mount();
    const full = {
      ...createDefaultProject(),
      positions: Array.from({ length: LATEX_MAX_POSITIONS }, (_, i) =>
        createPosition(`f${i}`)
      )
    };
    actSync(() =>
      h.current.actions.openProject({
        ...full,
        selectedId: full.positions[0]!.id
      })
    );
    assert.equal(h.current.isFull, true);
    actSync(() => h.current.actions.addFen(OTHER));
    assert.equal(h.current.project.positions.length, LATEX_MAX_POSITIONS);
    actSync(() => h.current.actions.remove(full.positions[0]!.id));
    assert.equal(h.current.isFull, false);
    h.unmount();
  });

  test('persists changes to storage after the debounce and on unmount', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const h = mount();
    actSync(() => h.current.actions.updateSettings({ title: 'Saved' }));
    assert.equal(storage.getItem(LATEX_STORAGE_KEY), null);
    actSync(() => t.mock.timers.tick(300));
    assert.equal(
      JSON.parse(storage.getItem(LATEX_STORAGE_KEY) ?? 'null').settings.title,
      'Saved'
    );
    actSync(() => h.current.actions.updateSettings({ title: 'Later' }));
    h.unmount();
    assert.equal(
      JSON.parse(storage.getItem(LATEX_STORAGE_KEY) ?? 'null').settings.title,
      'Later'
    );
  });
});
