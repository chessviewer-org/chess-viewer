import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { LATEX_MAX_POSITIONS } from '@chessviewer-org/chess-viewer';

import {
  CLASS_OPTIONS,
  COLUMN_OPTIONS,
  FONT_OPTIONS,
  MODE_OPTIONS,
  PACKAGE_COPY,
  PAPER_OPTIONS,
  SIZE_OPTIONS
} from '@/views/latex/components/SettingsPanel/options';
import { readFenFromClipboard } from '@/views/latex/utils/clipboardFen';
import {
  applySharedFields,
  duplicatePosition,
  movePosition,
  patchPosition,
  patchSettings,
  removePosition,
  selectPosition
} from '@/views/latex/utils/projectEdits';

import { restoreStubs, stubGlobal } from '@tests/support/globals';
import { captions, ids, projectOf, START } from '@tests/support/pageFixtures';

describe('latex project edits', () => {
  test('selectPosition changes the selection only to a known other position', () => {
    const project = projectOf(3);
    const [, second] = project.positions;
    assert.equal(selectPosition(project, 'missing'), project);
    assert.equal(selectPosition(project, project.selectedId), project);
    assert.deepEqual(selectPosition(project, second!.id), {
      ...project,
      selectedId: second!.id
    });
  });

  test('patchPosition returns the same project for unknown ids and no-op patches', () => {
    const project = projectOf(2);
    const first = project.positions[0]!;
    assert.equal(patchPosition(project, 'missing', { author: 'X' }), project);
    assert.equal(patchPosition(project, first.id, { author: 'A' }), project);
    assert.equal(patchPosition(project, first.id, {}), project);
    assert.equal(patchPosition(project, first.id, { id: 'other' }), project);
  });

  test('patchPosition updates one position, keeps its id and the others by reference', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    const next = patchPosition(project, b!.id, { id: 'evil', author: 'New' });
    assert.deepEqual(next.positions, [a, { ...b, author: 'New' }, c]);
    assert.equal(next.positions[0], a);
    assert.equal(next.positions[2], c);
    assert.equal(project.positions[1]!.author, 'A');
  });

  test('patchSettings only produces a new project when a value differs', () => {
    const project = projectOf(1);
    assert.equal(patchSettings(project, {}), project);
    assert.equal(
      patchSettings(project, { latexPackage: project.settings.latexPackage }),
      project
    );
    assert.deepEqual(patchSettings(project, { columns: 3 }).settings, {
      ...project.settings,
      columns: 3
    });
  });

  test('duplicatePosition inserts a copy after the source and selects it', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    const next = duplicatePosition(project, b!.id);
    assert.equal(next.positions.length, 4);
    const copy = next.positions[2]!;
    assert.deepEqual({ ...copy, id: b!.id }, b);
    assert.notEqual(copy.id, b!.id);
    assert.deepEqual(
      next.positions.filter((p) => p !== copy),
      [a, b, c]
    );
    assert.equal(next.selectedId, copy.id);
  });

  test('duplicatePosition ignores unknown ids and a full project', () => {
    const project = projectOf(2);
    assert.equal(duplicatePosition(project, 'missing'), project);
    const full = projectOf(LATEX_MAX_POSITIONS);
    assert.equal(duplicatePosition(full, full.positions[0]!.id), full);
    const almost = projectOf(LATEX_MAX_POSITIONS - 1);
    assert.equal(
      duplicatePosition(almost, almost.positions[0]!.id).positions.length,
      LATEX_MAX_POSITIONS
    );
  });

  test('removePosition moves the selection to the neighbour at the same index', () => {
    const project = projectOf(3, 1);
    const [a, , c] = project.positions;
    const next = removePosition(project, project.selectedId);
    assert.deepEqual(ids(next), [a!.id, c!.id]);
    assert.equal(next.selectedId, c!.id);
  });

  test('removePosition selects the previous position when the last one goes', () => {
    const project = projectOf(3, 2);
    const next = removePosition(project, project.selectedId);
    assert.equal(next.selectedId, project.positions[1]!.id);
    assert.equal(next.positions.length, 2);
  });

  test('removePosition keeps the selection when another position is removed', () => {
    const project = projectOf(3, 2);
    const next = removePosition(project, project.positions[0]!.id);
    assert.equal(next.selectedId, project.selectedId);
    assert.deepEqual(captions(next), ['c1', 'c2']);
  });

  test('removePosition ignores unknown ids', () => {
    const project = projectOf(2);
    assert.equal(removePosition(project, 'missing'), project);
  });

  test('removePosition on the only position leaves an empty project with the same settings', () => {
    const project = patchSettings(projectOf(1), { columns: 3 });
    const next = removePosition(project, project.selectedId);
    assert.deepEqual(next.settings, project.settings);
    assert.deepEqual(next.positions, []);
    assert.equal(next.selectedId, '');
  });

  test('movePosition swaps neighbours and refuses to leave the list', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    assert.deepEqual(ids(movePosition(project, a!.id, 1)), [
      b!.id,
      a!.id,
      c!.id
    ]);
    assert.deepEqual(ids(movePosition(project, c!.id, -1)), [
      a!.id,
      c!.id,
      b!.id
    ]);
    assert.equal(movePosition(project, a!.id, -1), project);
    assert.equal(movePosition(project, c!.id, 1), project);
    assert.equal(movePosition(project, 'missing', 1), project);
    assert.equal(
      movePosition(projectOf(1), projectOf(1).positions[0]!.id, 1).positions
        .length,
      1
    );
  });

  test('applySharedFields rewrites only positions that differ', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    const mixed = patchPosition(project, b!.id, { author: 'B' });
    const next = applySharedFields(mixed, { author: 'A', award: '1st' });
    assert.deepEqual(
      next.positions.map((p) => [p.author, p.award]),
      [
        ['A', '1st'],
        ['A', '1st'],
        ['A', '1st']
      ]
    );
    assert.deepEqual(ids(next), [a!.id, mixed.positions[1]!.id, c!.id]);
    assert.equal(applySharedFields(next, { author: 'A', award: '1st' }), next);
    assert.equal(applySharedFields(project, {}), project);
  });

  test('applySharedFields keeps unchanged positions by reference', () => {
    const base = projectOf(2);
    const first = patchPosition(base, base.positions[0]!.id, { event: 'E' });
    const next = applySharedFields(first, { event: 'E' });
    assert.notEqual(next, first);
    assert.equal(next.positions[0], first.positions[0]);
    assert.notEqual(next.positions[1], first.positions[1]);
    assert.deepEqual(
      next.positions.map((p) => p.event),
      ['E', 'E']
    );
    assert.equal(applySharedFields(next, { event: 'E' }), next);
  });
});

describe('clipboard fen', () => {
  afterEach(restoreStubs);

  const clipboard = (readText: () => Promise<string>) =>
    stubGlobal('navigator', { clipboard: { readText } });

  test('returns the trimmed text when it is a usable fen', async () => {
    clipboard(async () => `  ${START}\n`);
    assert.deepEqual(await readFenFromClipboard(), { ok: true, fen: START });
  });

  test('rejects clipboard text that is not a fen', async () => {
    const invalid = {
      ok: false,
      reason: 'The clipboard does not contain a valid FEN.'
    };
    for (const text of ['', '   ', 'hello world', '8/8/8/8 w - - 0 1']) {
      clipboard(async () => text);
      assert.deepEqual(await readFenFromClipboard(), invalid);
    }
  });

  test('reports a blocked clipboard when reading rejects or is unavailable', async () => {
    const blocked = {
      ok: false,
      reason: 'The browser blocked access to the clipboard.'
    };
    clipboard(() => Promise.reject(new Error('NotAllowedError')));
    assert.deepEqual(await readFenFromClipboard(), blocked);
    stubGlobal('navigator', {});
    assert.deepEqual(await readFenFromClipboard(), blocked);
  });
});

describe('latex settings options', () => {
  test('lists every package, mode and board size with its label', () => {
    assert.deepEqual(Object.keys(PACKAGE_COPY), [
      'diagram',
      'chessboard',
      'skak'
    ]);
    assert.deepEqual(
      MODE_OPTIONS.map((o) => [o.value, o.label]),
      [
        ['document', 'Document'],
        ['snippet', 'Snippet'],
        ['standalone', 'Figure']
      ]
    );
    assert.deepEqual(
      SIZE_OPTIONS.map((o) => o.value),
      ['tiny', 'small', 'normal', 'large']
    );
  });

  test('derives the numeric and text option lists from the shared ranges', () => {
    assert.deepEqual(COLUMN_OPTIONS, [
      { value: 1, label: '1' },
      { value: 2, label: '2' },
      { value: 3, label: '3' },
      { value: 4, label: '4' }
    ]);
    assert.deepEqual(CLASS_OPTIONS, [
      { value: 'article', label: 'Article' },
      { value: 'report', label: 'Report' },
      { value: 'book', label: 'Book' }
    ]);
    assert.deepEqual(PAPER_OPTIONS, [
      { value: 'a4', label: 'A4' },
      { value: 'a5', label: 'A5' },
      { value: 'letter', label: 'Letter' }
    ]);
    assert.deepEqual(FONT_OPTIONS, [
      { value: 10, label: '10 pt' },
      { value: 11, label: '11 pt' },
      { value: 12, label: '12 pt' }
    ]);
  });
});
