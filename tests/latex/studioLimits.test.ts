import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { boardOutlineWidth } from 'problemist';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import { flushPendingWrites } from '@/lib/platform/pendingWrites';
import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import type { LatexProject } from '@/modules/latex/project/projectModel';
import { useProjectPersistence } from '@/views/latex/hooks/useProjectPersistence';
import { useStudioView } from '@/views/latex/hooks/useStudioView';
import { editSelected } from '@/views/latex/utils/bulkEdits';
import {
  BULK_FILE_MAX_BYTES,
  BULK_INPUT_LIMIT,
  readBulkFile
} from '@/views/latex/utils/bulkImport';
import { generatePositionPreview } from '@/views/latex/utils/fairyPreview';
import { importPgn } from '@/views/latex/utils/pgnImport';
import {
  previewGlyphs,
  withPreviewPieces
} from '@/views/latex/utils/previewPieces';
import { movePosition } from '@/views/latex/utils/projectEdits';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/views/latex/utils/projectFile';

import { renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs, stubGlobal } from '@tests/support/globals';
import { session, storage } from '@tests/support/pagesEnv';

import { GLYPHS } from './previewFixtures';

const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';

function projectOf(count: number, selected = 0): LatexProject {
  const positions = Array.from({ length: count }, () => createPosition(FEN));
  return {
    ...createDefaultProject(),
    positions,
    selectedId: positions[selected]?.id ?? ''
  };
}
const places = (project: LatexProject, from: LatexProject) =>
  project.positions.map(({ id }) =>
    from.positions.findIndex((position) => position.id === id)
  );
const selectedPlace = (project: LatexProject, from: LatexProject) =>
  from.positions.findIndex(({ id }) => id === project.selectedId);

afterEach(() => {
  restoreStubs();
  session.clear();
  storage.clear();
});

describe('editing many diagrams', () => {
  test('removing the open diagram opens the one that took its place', () => {
    const remove = (selected: number, removed: number[]) => {
      const project = projectOf(4, selected);
      const next = editSelected(
        project,
        removed.map((index) => project.positions[index]!.id),
        { type: 'remove' }
      );
      return [places(next, project), selectedPlace(next, project)];
    };
    assert.deepEqual(remove(1, [1]), [[0, 2, 3], 2]);
    assert.deepEqual(remove(3, [3]), [[0, 1, 2], 2]);
    assert.deepEqual(remove(0, [2]), [[0, 1, 3], 0]);
    assert.deepEqual(remove(1, [0, 1, 2, 3]), [[], -1]);
  });

  test('copies fit up to the largest project', () => {
    const copy = (count: number) => {
      const project = projectOf(count);
      return editSelected(project, [project.selectedId], { type: 'duplicate' })
        .positions.length;
    };
    assert.equal(copy(LATEX_MAX_POSITIONS - 1), LATEX_MAX_POSITIONS);
    assert.equal(copy(LATEX_MAX_POSITIONS), LATEX_MAX_POSITIONS);
  });

  test('a diagram moves one place and stops at both ends', () => {
    const project = projectOf(3);
    const move = (index: number, direction: -1 | 1) =>
      movePosition(project, project.positions[index]!.id, direction);
    assert.deepEqual(places(move(1, -1), project), [1, 0, 2]);
    assert.deepEqual(places(move(1, 1), project), [0, 2, 1]);
    assert.equal(move(0, -1), project);
    assert.equal(move(2, 1), project);
    assert.equal(movePosition(project, 'missing', 1), project);
  });
});

describe('limits of imported files', () => {
  test('a pasted file is refused above its size and its length', async () => {
    const read = (size: number, length: number) =>
      readBulkFile({
        name: 'a.txt',
        size,
        text: async () => 'x'.repeat(length)
      });
    const full = await read(BULK_FILE_MAX_BYTES, BULK_INPUT_LIMIT);
    assert.equal(full.text?.length, BULK_INPUT_LIMIT);
    const refused = {
      text: null,
      error: 'That file is larger than 100 maximum-length problems.'
    };
    assert.deepEqual(await read(BULK_FILE_MAX_BYTES + 1, 1), refused);
    assert.deepEqual(await read(1, BULK_INPUT_LIMIT + 1), refused);
  });

  test('a project file is readable text of at most 16 MiB', () => {
    const project = projectOf(1);
    const text = serializeProject(project);
    assert.equal(text, JSON.stringify(JSON.parse(text), null, 2));
    assert.deepEqual(JSON.parse(text), project);
    assert.equal(PROJECT_FILE_MAX_BYTES, 16_777_216);
    const full = text.padEnd(PROJECT_FILE_MAX_BYTES);
    assert.deepEqual(parseProjectFile(full), project);
    assert.equal(parseProjectFile(`${full} `), null);
  });

  test('PGN texts are taken up to their limits', () => {
    const game = (site: number, comment: number, solution = 0) =>
      importPgn(
        `[Site "${'s'.repeat(site)}"]\n[Result "1-0"]\n\n1.e4 {${'c'.repeat(comment)}} e5 {${'d'.repeat(solution)}} 1-0`,
        { mode: 'mainline', includeInitial: false },
        2
      );
    const { positions, error } = game(500, 500);
    assert.equal(error, '');
    assert.deepEqual(
      positions.map(({ caption, source, remark }) => [
        caption,
        source.length,
        remark.length
      ]),
      [
        ['1-0', 500, 500],
        ['1-0', 500, 0]
      ]
    );
    assert.match(
      game(501, 1).error,
      /^The PGN text for Site exceeds the 500-character/
    );
    assert.match(game(1, 501).error, /^A PGN comment exceeds the 500-char/);
    const long = (length: number) =>
      importPgn(`1.e4 e5 {${'d'.repeat(length)}} *`, {
        mode: 'mainline',
        includeInitial: false
      });
    const overhead = long(10).positions[0]!.solution.length - 10;
    const comments = (length: number) =>
      importPgn(
        `1.e4 ${Array.from({ length: 5 }, (_, move) => `${['e5', 'd4', 'd5', 'c4', 'c5'][move]} {${'d'.repeat(length)}}`).join(' ')} *`,
        { mode: 'mainline', includeInitial: false }
      );
    assert.ok(overhead > 0);
    assert.equal(comments(300).error, '');
    assert.match(comments(450).error, /^A PGN continuation exceeds the 2000-/);
  });
});

describe('the drawn preview', () => {
  const placed = (flipped: boolean) =>
    [
      ...generatePositionPreview(
        {
          fen: '-Q7/8/8/8/8/8/8/6-B1 w - - 0 1',
          size: 240,
          flipped,
          squarePattern: 'hatched'
        },
        GLYPHS
      ).matchAll(
        /<svg x="([\d.]+)" y="([\d.]+)" width="30" height="30" viewBox="0 0 45 45">(<g class="cv-halo">)?/g
      )
    ].map(([, x, y, halo]) => [Number(x), Number(y), Boolean(halo)]);

  test('fairy pieces stand on their squares and turn with the board', () => {
    const inset = boardOutlineWidth(240);
    assert.deepEqual(placed(false), [
      [inset, inset, false],
      [inset + 180, inset + 210, true]
    ]);
    assert.deepEqual(placed(true), [
      [inset + 210, inset + 210, false],
      [inset + 30, inset, true]
    ]);
  });

  test('outlines get thicker only on squares below 32 pixels', () => {
    const style = (size: number, units = 45) =>
      /stroke-width:([\d.]+)px/.exec(
        withPreviewPieces('<title></title>', size, { ...GLYPHS, units })
      )?.[1];
    assert.equal(style(256), undefined);
    assert.equal(style(255), '1.27');
    assert.equal(style(80, 100), '9.00');
  });

  test('artwork units come from its width', () => {
    const units = (viewBox: string) =>
      previewGlyphs(
        Object.fromEntries(
          [...'KQRBNP'].flatMap((piece) =>
            ['w', 'b'].map((color) => [
              color + piece,
              `<svg viewBox="${viewBox}"><g/></svg>`
            ])
          )
        )
      )?.units;
    assert.equal(units('0 0 50 60'), 50);
    assert.equal(units('0,0,70,80'), 70);
    assert.equal(units('0 0'), 45);
    assert.equal(previewGlyphs({}), null);
  });
});

describe('the studio between visits', () => {
  test('starts on the diagrams and returns to the stored page', () => {
    stubGlobal('sessionStorage', session);
    const read = () => {
      const h = renderHook(useStudioView);
      const { view } = h.current;
      h.unmount();
      return view;
    };
    const start = {
      tab: 'diagrams',
      editing: false,
      preview: { mode: 'preview', pages: { preview: 0, code: 0 } }
    };
    assert.deepEqual(read(), start);
    session.setItem('cv_latex_incoming', '[]');
    assert.deepEqual(read(), start);
    session.setItem('cv_latex_incoming', '[{}]');
    assert.deepEqual(read(), { ...start, editing: true });
    session.clear();
    session.setItem(
      'cv_latex_view',
      JSON.stringify({ preview: { pages: { preview: 1, code: -1 } } })
    );
    assert.deepEqual(read().preview.pages, { preview: 1, code: 0 });
  });

  test('a closed studio no longer answers to a page that is leaving', () => {
    installFakeIndexedDb();
    const project = projectOf(1);
    const h = renderHook(
      (p: { project: LatexProject }) => useProjectPersistence(p.project),
      { project }
    );
    h.rerender({ project: { ...project, positions: [] } });
    h.unmount();
    const saved = storage.getItem('cv_latex_project');
    assert.notEqual(saved, null);
    storage.clear();
    flushPendingWrites();
    assert.equal(storage.getItem('cv_latex_project'), null);
  });
});

describe('an Olive file in the bulk import', () => {
  test('becomes Popeye problems without the broken ones', async () => {
    const text =
      'algebraic: {white: [Ka1]}\n---\nalgebraic: {white: [Ka9]}\n---\nalgebraic: {black: [Kb1]}';
    assert.deepEqual(
      await readBulkFile({ name: 'a.olv', size: 9, text: async () => text }),
      {
        text: 'BeginProblem\nPieces White Ka1\nEndProblem\n\nBeginProblem\nPieces Black Kb1\nEndProblem',
        error: null
      }
    );
  });
});
