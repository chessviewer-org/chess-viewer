import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import { logger } from '@/lib/platform/logger';
import { LATEX_HANDOFF_KEY } from '@/modules/latex/latexHandoff';
import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import {
  listProjects,
  readProject,
  storeProject
} from '@/modules/latex/project/projectLibrary';
import {
  LATEX_STORAGE_KEY,
  type LatexProject
} from '@/modules/latex/project/projectModel';
import { useLatexProject } from '@/views/latex/hooks/useLatexProject';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';
import { nextTask, restoreStubs } from '@tests/support/globals';
import { OTHER, START, THIRD } from '@tests/support/pageFixtures';
import { session, storage } from '@tests/support/pagesEnv';

let database: FakeIndexedDb;

const mount = () => renderHook(() => useLatexProject(false));
const fens = (project: LatexProject) => project.positions.map(({ fen }) => fen);
const settle = () =>
  actAsync(async () => {
    for (let turn = 0; turn < 10; turn++) await nextTask();
  });

function saved(count: number, title = ''): LatexProject {
  const base = createDefaultProject();
  const positions = Array.from({ length: count }, () => createPosition(START));
  return {
    ...base,
    positions,
    selectedId: positions[0]!.id,
    settings: { ...base.settings, title }
  };
}
const keep = (project: LatexProject) =>
  storage.setItem(LATEX_STORAGE_KEY, JSON.stringify(project));
const stage = (...positions: string[]) =>
  session.setItem(
    LATEX_HANDOFF_KEY,
    JSON.stringify(positions.map((fen) => ({ fen })))
  );

beforeEach(() => {
  database = installFakeIndexedDb();
});
afterEach(() => {
  restoreStubs();
  storage.clear();
  session.clear();
});

describe('positions sent to a saved project', () => {
  test('join a project of one diagram', async () => {
    keep(saved(1));
    stage(OTHER);
    const h = mount();
    await settle();
    assert.deepEqual(fens(h.current.project), [START, OTHER]);
    h.unmount();
  });

  test('may fill the last free place', async () => {
    const project = saved(LATEX_MAX_POSITIONS - 1);
    keep(project);
    stage(OTHER);
    const h = mount();
    await settle();
    assert.equal(h.current.project.id, project.id);
    assert.equal(h.current.isFull, true);
    h.unmount();
  });

  test('open a new project when they do not fit', async () => {
    const project = saved(LATEX_MAX_POSITIONS - 1);
    keep(project);
    stage(OTHER, THIRD);
    const h = mount();
    await settle();
    assert.deepEqual(fens(h.current.project), [OTHER, THIRD]);
    assert.notEqual(h.current.project.id, project.id);
    assert.equal(
      (await readProject(project.id))?.positions.length,
      LATEX_MAX_POSITIONS - 1
    );
    h.unmount();
  });
});

test('the open copy of a small project wins over the library copy', async () => {
  const project = saved(1, 'New');
  await storeProject({
    ...project,
    settings: { ...project.settings, title: 'Old' }
  });
  keep(project);
  const h = mount();
  await settle();
  assert.equal(h.current.project.settings.title, 'New');
  h.unmount();
});

test('opening another project first keeps the last edit of this one', async () => {
  const project = saved(1);
  keep(project);
  const h = mount();
  actSync(() => h.current.actions.updateSettings({ title: 'Last words' }));
  actSync(() => h.current.actions.openProject(saved(2)));
  await settle();
  const titles = (await listProjects()).map(({ id, project: { settings } }) => [
    id,
    settings.title
  ]);
  assert.deepEqual(
    titles.filter(([id]) => id === project.id),
    [[project.id, 'Last words']]
  );
  h.unmount();
});

test('a page that was left says nothing about a library it cannot read', async (t) => {
  const log = t.mock.method(logger, 'error', () => {});
  await storeProject(saved(1));
  database.failReads('chessviewer-latex', new Error('broken'));
  const left = mount();
  left.unmount();
  await settle();
  assert.equal(log.mock.callCount(), 0);
  const stays = mount();
  await settle();
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments[0]),
    ['Could not read the LaTeX project:']
  );
  stays.unmount();
});

test('typing in one field is one undo step, a choice is always its own', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  keep(saved(1));
  const h = mount();
  const { actions } = h.current;
  const { id } = h.current.project.positions[0]!;
  const steps = (...edits: Array<() => void>) => {
    actSync(() => actions.endEdit());
    const before = h.current.project;
    for (const edit of edits) actSync(edit);
    let count = 0;
    for (; h.current.project !== before; count++) {
      assert.ok(h.current.canUndo);
      actSync(() => actions.undo());
    }
    return count;
  };
  assert.deepEqual(
    [
      steps(
        () => actions.updatePosition(id, { author: 'A' }),
        () => actions.updatePosition(id, { author: 'Al' })
      ),
      steps(
        () => actions.updatePosition(id, { flipped: true }),
        () => actions.updatePosition(id, { flipped: false })
      ),
      steps(
        () => actions.updateSettings({ title: 'B' }),
        () => actions.updateSettings({ title: 'Bo' })
      ),
      steps(
        () => actions.updateSettings({ columns: 1 }),
        () => actions.updateSettings({ columns: 3 })
      )
    ],
    [1, 2, 1, 2]
  );
  h.unmount();
});
