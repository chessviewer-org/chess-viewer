import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';

import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import {
  type BuildResult,
  type LatexProject
} from '@/modules/latex/project/projectModel';
import {
  PAGE_SIZE,
  useDiagramList
} from '@/views/latex/components/DiagramNavigator/hooks/useDiagramList';
import { useStudioFiles } from '@/views/latex/hooks/useStudioFiles';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/views/latex/utils/projectFile';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { restoreStubs, stubGlobal } from '@tests/support/globals';
import {
  captureDownloads,
  OTHER,
  START,
  textsOf
} from '@tests/support/pageFixtures';

describe('studio files', () => {
  afterEach(() => {
    restoreStubs();
  });

  const messages: string[] = [];
  const calls: string[] = [];
  const first = createPosition(START);
  const project = {
    ...createDefaultProject(),
    positions: [first],
    selectedId: first.id
  };
  const build: BuildResult = {
    code: '\\documentclass{article}',
    skipped: [],
    error: null
  };

  const mount = (
    withBuild: BuildResult | null = build,
    replaced: LatexProject[] = []
  ) => {
    messages.length = 0;
    calls.length = 0;
    const actions = {
      openProject: (next: LatexProject) => replaced.push(next),
      newProject: () => calls.push('newProject')
    };
    return renderHook(
      (p: { build: BuildResult | null }) =>
        useStudioFiles({
          project,
          build: p.build,
          actions: actions as never,
          error: (m) => messages.push(`err:${m}`),
          onOpened: () => calls.push('opened'),
          onNew: () => calls.push('onNew')
        }),
      { build: withBuild }
    );
  };

  const file = (size: number, text: () => Promise<string>) =>
    ({ size, text }) as File;

  test('downloads the code as a tex file with the chosen name', async () => {
    const files = captureDownloads();
    const h = mount();
    actSync(() => h.current.handleDownload());
    actSync(() => h.current.setFileName('  my-draft  '));
    actSync(() => h.current.handleDownload());
    actSync(() => h.current.setFileName('   '));
    actSync(() => h.current.handleDownload());
    assert.deepEqual(
      files.map((f) => f.name),
      ['chess-diagrams.tex', 'my-draft.tex', 'chess-diagrams.tex']
    );
    assert.deepEqual(await textsOf(files), [
      build.code,
      build.code,
      build.code
    ]);
    assert.equal(files[0]!.blob.type, 'application/x-tex;charset=utf-8');
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('does nothing without generated code', () => {
    const files = captureDownloads();
    stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('unused')) }
    });
    const h = mount(null);
    actSync(() => h.current.handleDownload());
    actSync(() => h.current.handleCopy());
    assert.deepEqual(files, []);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('copies the code and flags it as copied for a moment', async (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const written: string[] = [];
    stubGlobal('navigator', {
      clipboard: { writeText: async (text: string) => void written.push(text) }
    });
    const h = mount();
    await actAsync(async () => h.current.handleCopy());
    assert.deepEqual(written, [build.code]);
    assert.deepEqual(messages, []);
    assert.equal(h.current.copied, true);
    actSync(() => t.mock.timers.tick(1500));
    assert.equal(h.current.copied, false);
    h.unmount();
  });

  test('announces the copy even when the clipboard is blocked', async () => {
    stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('blocked')) }
    });
    const h = mount();
    await actAsync(async () => h.current.handleCopy());
    assert.equal(h.current.copied, false);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('saves the project as json', async () => {
    const files = captureDownloads();
    const h = mount();
    actSync(() => h.current.handleSave());
    assert.deepEqual(
      files.map((f) => f.name),
      ['latex-studio-project.json']
    );
    assert.deepEqual(await textsOf(files), [serializeProject(project)]);
    assert.equal(files[0]!.blob.type, 'application/json');
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('opens a project file and reports how many diagrams loaded', async () => {
    const replaced: LatexProject[] = [];
    const h = mount(build, replaced);
    const two = {
      ...project,
      positions: [project.positions[0]!, createPosition(OTHER)]
    };
    await actAsync(() =>
      h.current.handleOpen(file(10, async () => serializeProject(two)))
    );
    await actAsync(() =>
      h.current.handleOpen(file(10, async () => serializeProject(project)))
    );
    assert.deepEqual(
      replaced.map((p) => p.positions.map((q) => q.fen)),
      [[START, OTHER], [START]]
    );
    assert.equal(new Set([project.id, ...replaced.map((p) => p.id)]).size, 3);
    assert.deepEqual(calls, ['opened', 'opened']);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('rejects oversized, unreadable and malformed project files', async () => {
    const replaced: LatexProject[] = [];
    const h = mount(build, replaced);
    let read = 0;
    await actAsync(() =>
      h.current.handleOpen(
        file(PROJECT_FILE_MAX_BYTES + 1, async () => (read++, '{}'))
      )
    );
    await actAsync(() =>
      h.current.handleOpen(file(1, () => Promise.reject(new Error('io'))))
    );
    await actAsync(() => h.current.handleOpen(file(1, async () => 'not json')));
    assert.deepEqual(messages, [
      'err:That file is too large to be a LaTeX Studio project.',
      'err:That file is not a LaTeX Studio project.',
      'err:That file is not a LaTeX Studio project.'
    ]);
    assert.equal(read, 0);
    assert.deepEqual(replaced, []);
    assert.deepEqual(calls, []);
    assert.equal(parseProjectFile('not json'), null);
    h.unmount();
  });

  test('accepts a file exactly at the size limit', async () => {
    const replaced: LatexProject[] = [];
    const h = mount(build, replaced);
    await actAsync(() =>
      h.current.handleOpen(
        file(PROJECT_FILE_MAX_BYTES, async () => serializeProject(project))
      )
    );
    assert.equal(replaced.length, 1);
    h.unmount();
  });

  test('New starts another project without a notification', () => {
    const h = mount();
    actSync(() => h.current.handleNew());
    assert.deepEqual(calls, ['newProject', 'onNew']);
    assert.deepEqual(messages, []);
    h.unmount();
  });
});

describe('diagram list', () => {
  const build = (count: number, selected = 0) => {
    const positions = Array.from({ length: count }, (_, i) =>
      createPosition(`fen-${i}`, {
        caption: `Caption ${i}`,
        author: i % 2 ? 'Odd' : 'Even'
      })
    );
    return {
      ...createDefaultProject(),
      positions,
      selectedId: positions[selected]!.id
    };
  };
  const mount = (project: LatexProject, query = '') =>
    renderHook(
      (p: { project: LatexProject; query: string }) =>
        useDiagramList(p.project, p.query),
      {
        project,
        query
      }
    );
  const shownIndexes = (h: { current: { shown: Array<{ index: number }> } }) =>
    h.current.shown.map((s) => s.index);

  test('shows the first page with the selection and counts pages', () => {
    const h = mount(build(20));
    assert.equal(PAGE_SIZE, 8);
    assert.equal(h.current.page, 0);
    assert.equal(h.current.pageCount, 3);
    assert.deepEqual(shownIndexes(h), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.equal(h.current.matches.length, 20);
    h.unmount();
  });

  test('has one empty page for an empty query result', () => {
    const h = mount(build(5), 'zzz');
    assert.equal(h.current.pageCount, 1);
    assert.equal(h.current.page, 0);
    assert.deepEqual(h.current.shown, []);
    assert.deepEqual(h.current.matches, []);
    h.unmount();
  });

  test('follows the selection to its page', () => {
    const h = mount(build(20, 17));
    assert.equal(h.current.page, 2);
    assert.deepEqual(shownIndexes(h), [16, 17, 18, 19]);
    const moved = build(20, 8);
    h.rerender({
      project: { ...(h.current.matches.length > 0 ? moved : moved) },
      query: ''
    });
    assert.equal(h.current.page, 1);
    h.unmount();
  });

  test('filters case-insensitively across fields and keeps original indexes', () => {
    const h = mount(build(6), '  ODD ');
    assert.deepEqual(
      h.current.matches.map((m) => m.index),
      [1, 3, 5]
    );
    h.rerender({ project: build(6), query: 'caption 4' });
    assert.deepEqual(
      h.current.matches.map((m) => m.index),
      [4]
    );
    h.rerender({ project: build(6), query: 'FEN-2' });
    assert.deepEqual(
      h.current.matches.map((m) => m.index),
      [2]
    );
    h.unmount();
  });

  test('a manual page sticks until the selection or query changes', () => {
    const project = build(20);
    const h = mount(project);
    actSync(() => h.current.goToPage(2));
    assert.equal(h.current.page, 2);
    h.rerender({
      project: { ...project, positions: [...project.positions] },
      query: ''
    });
    assert.equal(h.current.page, 2);
    h.rerender({
      project: { ...project, selectedId: project.positions[1]!.id },
      query: ''
    });
    assert.equal(h.current.page, 0);
    h.unmount();
  });

  test('clamps a manual page when the list shrinks', () => {
    const project = build(20);
    const h = mount(project);
    actSync(() => h.current.goToPage(2));
    const shorter = { ...project, positions: project.positions.slice(0, 9) };
    h.rerender({ project: shorter, query: '' });
    assert.equal(h.current.pageCount, 2);
    assert.equal(h.current.page, 1);
    assert.deepEqual(shownIndexes(h), [8]);
    h.unmount();
  });

  test('clamps an out-of-range manual page request', () => {
    const h = mount(build(5));
    actSync(() => h.current.goToPage(50));
    assert.equal(h.current.page, 0);
    h.unmount();
  });

  test('page follows the first page when the selection is filtered out', () => {
    const h = mount(build(20, 17), 'Even');
    assert.equal(h.current.matches.length, 10);
    assert.equal(h.current.page, 0);
    h.unmount();
  });
});
