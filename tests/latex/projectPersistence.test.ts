import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';

import { createDefaultProject } from '@/modules/latex/project/positions';
import {
  LATEX_STORAGE_KEY,
  type LatexProject
} from '@/modules/latex/project/projectModel';
import { useProjectPersistence } from '@/views/latex/hooks/useProjectPersistence';

import { renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs, stubProperty } from '@tests/support/globals';
import { storage } from '@tests/support/pagesEnv';

import '@tests/support/pageFixtures';

describe('project persistence', () => {
  beforeEach(() => {
    installFakeIndexedDb();
  });

  afterEach(() => {
    restoreStubs();
    storage.clear();
  });

  const writes = () => storage.getItem(LATEX_STORAGE_KEY);
  const mount = (project: LatexProject) =>
    renderHook(
      (p: { project: LatexProject }) => useProjectPersistence(p.project),
      {
        project
      }
    );
  const edited = (project: LatexProject, title: string): LatexProject => ({
    ...project,
    settings: { ...project.settings, title }
  });

  test('does not write an untouched project', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    t.mock.timers.tick(1000);
    assert.equal(writes(), null);
    h.unmount();
    assert.equal(writes(), null);
  });

  test('writes a changed project after the debounce, once', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    t.mock.timers.tick(299);
    assert.equal(writes(), null);
    t.mock.timers.tick(1);
    assert.equal(writes(), JSON.stringify(next));
    storage.removeItem(LATEX_STORAGE_KEY);
    h.unmount();
    assert.equal(writes(), null);
  });

  test('restarts the debounce on every change and saves only the latest', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    h.rerender({ project: edited(project, 'one') });
    t.mock.timers.tick(200);
    const last = edited(project, 'two');
    h.rerender({ project: last });
    t.mock.timers.tick(200);
    assert.equal(writes(), null);
    t.mock.timers.tick(100);
    assert.equal(writes(), JSON.stringify(last));
    h.unmount();
  });

  test('flushes a pending change on unmount', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    h.unmount();
    assert.equal(writes(), JSON.stringify(next));
  });

  test('flushes a pending change when the page is hidden', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    dispatchEvent(new Event('pagehide'));
    assert.equal(writes(), JSON.stringify(next));
    h.unmount();
  });

  test('retries a failed write on the next flush', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    stubProperty(storage, 'setItem', () => {
      throw new Error('quota');
    });
    h.rerender({ project: next });
    t.mock.timers.tick(300);
    assert.equal(writes(), null);
    restoreStubs();
    installFakeIndexedDb();
    h.unmount();
    assert.equal(writes(), JSON.stringify(next));
  });

  test('returns a ref to the latest project', () => {
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    assert.equal(h.current.latest.current, next);
    h.unmount();
  });
});
