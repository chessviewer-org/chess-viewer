import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { LatexBoardSize, LatexPackage } from 'problemist/latex';

import { createDefaultProject } from '@/modules/latex/project/positions';
import {
  DEFAULT_SETTINGS,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import {
  boardWidthMm,
  estimateFit,
  previewSheet
} from '@/views/latex/utils/layoutFit';
import {
  createProjectHistory,
  editProjectHistory,
  endProjectEdit,
  navigateProjectHistory,
  redoProjectHistory,
  undoProjectHistory
} from '@/views/latex/utils/projectHistory';

const settings = (patch: Partial<StudioSettings>): StudioSettings => ({
  ...DEFAULT_SETTINGS,
  ...patch
});
const round = (value: number) => Math.round(value * 1000) / 1000;
const SIZES: LatexBoardSize[] = ['tiny', 'small', 'normal', 'large'];

describe('the measured width of a board', () => {
  const widths = (latexPackage: LatexPackage, showMover: boolean) =>
    SIZES.map((boardSize) =>
      round(boardWidthMm(settings({ latexPackage, boardSize, showMover })))
    );
  const points = (...values: number[]) =>
    values.map((value) => round((value * 25.4) / 72));

  test('is that of the package and grows by the mover only in chessboard', () => {
    const skak = points(81.6, 121.5, 161.4, 241.1);
    const diagram = points(103.2, 103.2, 119.1, 135);
    assert.deepEqual(widths('skak', false), skak);
    assert.deepEqual(widths('skak', true), skak);
    assert.deepEqual(widths('diagram', true), diagram);
    assert.deepEqual(
      widths('chessboard', false),
      points(99.6, 149.4, 199.2, 298.8)
    );
    assert.deepEqual(
      widths('chessboard', true),
      points(111.6, 167.4, 223.2, 334.8)
    );
  });
});

describe('the sheet of the preview', () => {
  const sheet = (patch: Partial<StudioSettings>) => {
    const { widthMm, heightMm, marginMm, rows, fontMm } = previewSheet(
      settings({ latexPackage: 'skak', boardSize: 'small', ...patch })
    );
    return [round(widthMm), heightMm, marginMm, rows, round(fontMm)];
  };

  test('has the size of the paper', () => {
    const document = { mode: 'document', marginMm: 20, fontSize: 12 } as const;
    assert.deepEqual(
      (['a4', 'a5', 'letter'] as const).map((paper) =>
        sheet({ ...document, paper })
      ),
      [
        [210, 297, 20, 3, 4.233],
        [148, 210, 20, 2, 4.233],
        [216, 279, 20, 3, 4.233]
      ]
    );
  });

  test('is cropped around figures and snippets', () => {
    const font = { fontSize: 10 } as const;
    assert.deepEqual(
      [
        sheet({ ...font, mode: 'standalone', columns: 1 }),
        sheet({ ...font, mode: 'standalone', columns: 2 }),
        sheet({ ...font, mode: 'snippet', columns: 3 })
      ],
      [
        [182, null, 6, 2, 3.528],
        [182, null, 6, 3, 3.528],
        [133.708, null, 6, 3, 3.528]
      ]
    );
  });

  test('has a whole row as soon as it fits exactly', () => {
    const rows = (marginMm: number) =>
      previewSheet(
        settings({
          mode: 'document',
          paper: 'a4',
          latexPackage: 'skak',
          boardSize: 'large',
          fontSize: 10,
          marginMm
        })
      ).rows;
    const rowMm = ((241.1 + 6 * 1.375 * 10) * 25.4) / 72;
    const exact = (297 - rowMm * 2) / 2;
    assert.deepEqual([rows(exact - 0.01), rows(exact + 0.01)], [2, 1]);
  });
});

describe('the fit of the columns', () => {
  test('counts the gaps between them', () => {
    const fit = (columns: number, marginMm = 20) => {
      const report = estimateFit(
        settings({
          mode: 'document',
          paper: 'a4',
          latexPackage: 'skak',
          boardSize: 'small',
          columns: columns,
          marginMm
        })
      );
      return [round(report.cellMm), report.fits, report.maxColumns];
    };
    assert.deepEqual(fit(1), [170, true, 3]);
    assert.deepEqual(fit(2), [83.3, true, 3]);
    assert.deepEqual(fit(3), [54.4, true, 3]);
    assert.equal(fit(3, 85)[2], 0);
    const width = (121.5 * 25.4) / 72;
    const exact = (210 - width) / 2;
    assert.deepEqual(
      [fit(1, exact - 0.001)[2], fit(1, exact + 0.001)[2]],
      [1, 0]
    );
  });
});

test('a board exactly as wide as its column fits', () => {
  const board = settings({
    mode: 'document',
    paper: 'a4',
    latexPackage: 'skak',
    boardSize: 'normal',
    columns: 1
  });
  const marginMm = (210 - boardWidthMm(board)) / 2;
  const { boardMm, cellMm, fits, maxColumns } = estimateFit({
    ...board,
    marginMm
  });
  assert.equal(cellMm, boardMm);
  assert.deepEqual([fits, maxColumns], [true, 1]);
});

describe('the undo history of a project', () => {
  const first = createDefaultProject();
  const next = () => createDefaultProject();
  const typed = (time: number, key: string | null = 'title') =>
    editProjectHistory(
      editProjectHistory(createProjectHistory(first), next, 'title', 1000),
      next,
      key,
      time
    ).past.length;

  test('typing within three quarters of a second is one step', () => {
    assert.deepEqual(
      [typed(1000), typed(1750), typed(1751), typed(999)],
      [1, 1, 2, 2]
    );
    assert.deepEqual([typed(1100, 'author'), typed(1100, null)], [2, 2]);
  });

  test('an edit without a key or a time stands alone', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: 5000 });
    const edited = editProjectHistory(createProjectHistory(first), next);
    assert.equal(edited.group, null);
    const keyed = editProjectHistory(createProjectHistory(first), next, 'a');
    assert.deepEqual(keyed.group, { key: 'a', time: 5000 });
  });

  test('ending an edit or moving on closes the step', () => {
    const history = editProjectHistory(
      createProjectHistory(first),
      next,
      'title',
      1000
    );
    const ended = endProjectEdit(history);
    assert.deepEqual(ended, { ...history, group: null });
    assert.equal(endProjectEdit(ended), ended);
    const moved = navigateProjectHistory(history, next);
    assert.equal(moved.group, null);
    assert.equal(moved.past, history.past);
    assert.equal(
      navigateProjectHistory(history, (project) => project),
      history
    );
  });

  test('undo and redo walk the same steps and stop at the ends', () => {
    let history = createProjectHistory(first);
    const [second, third] = [next(), next()];
    history = editProjectHistory(history, () => second);
    history = editProjectHistory(history, () => third);
    const undone = undoProjectHistory(undoProjectHistory(history));
    assert.deepEqual(
      [undone.past, undone.present, undone.future],
      [[], first, [second, third]]
    );
    assert.equal(undoProjectHistory(undone), undone);
    const redone = redoProjectHistory(redoProjectHistory(undone));
    assert.deepEqual(redone, history);
    assert.equal(redoProjectHistory(redone), redone);
  });
});
