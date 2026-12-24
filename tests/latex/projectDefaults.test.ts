import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { LATEX_MARGIN_RANGE_MM, LATEX_MAX_POSITIONS } from 'problemist/latex';
import { POPEYE_FOREIGN_TABLES } from 'problemist/popeye';

import {
  consumeStagedPositions,
  LATEX_HANDOFF_KEY,
  stageLatexPositions
} from '@/modules/latex/latexHandoff';
import {
  createDefaultProject,
  createPosition,
  invalidBulkEntries,
  newPositionId,
  parseBulkInput,
  splitPopeyeCredits
} from '@/modules/latex/project/positions';
import {
  forgetLibrary,
  listProjects,
  storeProject
} from '@/modules/latex/project/projectLibrary';
import {
  DEFAULT_SETTINGS,
  LATEX_STORAGE_KEY,
  TITLE_LIMIT
} from '@/modules/latex/project/projectModel';
import { loadProject } from '@/modules/latex/project/projectStorage';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';
const problem = (...lines: string[]) =>
  ['BeginProblem', ...lines, 'Pieces White Ka1 Black Kh1', 'EndProblem'].join(
    '\n'
  );

describe('a new LaTeX project', () => {
  afterEach(restoreStubs);

  test('starts empty with the documented settings', () => {
    const { id, ...project } = createDefaultProject();
    assert.match(id, /^project-p[0-9a-z]+$/);
    assert.deepEqual(project, {
      version: 1,
      positions: [],
      selectedId: '',
      settings: {
        latexPackage: 'diagram',
        mode: 'document',
        boardSize: 'normal',
        showCoords: true,
        showMover: true,
        columns: 2,
        documentClass: 'article',
        paper: 'a4',
        fontSize: 11,
        marginMm: 20,
        title: '',
        documentAuthor: '',
        numbering: true,
        pieceCount: true,
        solutions: true,
        captionStyle: 'problem'
      }
    });
    assert.notEqual(project.settings, DEFAULT_SETTINGS);
    assert.notEqual(newPositionId(), newPositionId());
  });

  test('stored numbers and texts are accepted up to their limits', () => {
    const localStorage = memoryStorage();
    stubGlobal('window', { localStorage });
    const load = (settings: object, id = 'x') => {
      localStorage.setItem(
        LATEX_STORAGE_KEY,
        JSON.stringify({ ...createDefaultProject(), id, settings })
      );
      return loadProject();
    };
    const { min, max } = LATEX_MARGIN_RANGE_MM;
    for (const [marginMm, kept] of [
      [min - 1, 20],
      [min, min],
      [max, max],
      [max + 1, 20],
      [min + 0.5, 20]
    ])
      assert.equal(
        load({ marginMm }).settings.marginMm,
        kept,
        String(marginMm)
      );
    assert.equal(TITLE_LIMIT, 200);
    assert.equal(load({ title: 't'.repeat(201) }).settings.title.length, 200);
    assert.equal(load({}, 'i'.repeat(61)).id, 'i'.repeat(60));
  });

  test('the library can be forgotten, also without a database', async () => {
    const database = installFakeIndexedDb();
    await storeProject({
      ...createDefaultProject(),
      positions: [createPosition(FEN)]
    });
    assert.equal((await listProjects()).length, 1);
    await forgetLibrary();
    assert.deepEqual(await listProjects(), []);
    assert.ok(database);
    stubGlobal('indexedDB', undefined);
    await forgetLibrary();
  });
});

describe('pasted positions', () => {
  test('credits up to 500 characters leave the Popeye text', () => {
    const credit = (length: number) => {
      const text = problem(`Author ${'a'.repeat(length)}`, 'Origin  ');
      const { fen, credits } = splitPopeyeCredits(text);
      return [credits.author?.length, /Author/i.test(fen), credits.source];
    };
    assert.deepEqual(credit(500), [500, false, undefined]);
    assert.deepEqual(credit(501), [undefined, true, undefined]);
  });

  test('only filled credits are taken from a problem', () => {
    const text = problem('Origin  ', 'Condition Circe', 'Award 1st Prize');
    assert.deepEqual(splitPopeyeCredits(text).credits, { award: '1st Prize' });
  });

  test('an unfinished problem is counted line by line beside usable ones', () => {
    const text = [FEN, 'BeginProblem', FEN, '', 'nonsense'].join('\n');
    assert.deepEqual(
      parseBulkInput(text).map(({ fen }) => fen),
      [FEN, FEN]
    );
    assert.equal(invalidBulkEntries(text), 2);
    const closed = [problem(), FEN, problem('Author A')].join('\r\n');
    assert.equal(parseBulkInput(closed).length, 3);
    assert.equal(invalidBulkEntries(closed), 0);
  });

  test('a paste stops at the largest number of positions', () => {
    const lines = Array.from({ length: LATEX_MAX_POSITIONS + 1 }, () => FEN);
    assert.equal(parseBulkInput(lines.join('\n')).length, LATEX_MAX_POSITIONS);
  });

  test('handed over texts are cut and read once', (t) => {
    t.after(restoreStubs);
    stubGlobal('window', { sessionStorage: memoryStorage() });
    assert.equal(
      stageLatexPositions([
        { fen: FEN, caption: 'c'.repeat(501), solution: 's'.repeat(2001) }
      ]),
      true
    );
    const [staged] = consumeStagedPositions();
    assert.deepEqual(
      [staged?.fen, staged?.flipped, staged?.caption.length],
      [FEN, false, 500]
    );
    assert.equal(staged?.solution.length, 2000);
    assert.equal(window.sessionStorage.getItem(LATEX_HANDOFF_KEY), null);
    assert.deepEqual(consumeStagedPositions(), []);
  });

  test('a new diagram is empty and not flipped', () => {
    const { id, fen, flipped, captionStyle, ...rest } = createPosition('x');
    assert.match(id, /^p[0-9a-z]+$/);
    assert.deepEqual([fen, flipped, captionStyle], ['x', false, null]);
    assert.deepEqual(
      Object.values(rest).filter(
        (value) => value !== '' && !value.startsWith('#')
      ),
      []
    );
  });

  test('a problem in any Popeye language is one entry', () => {
    for (const { begin, problemEnd } of Object.values(POPEYE_FOREIGN_TABLES))
      assert.equal(
        invalidBulkEntries(`${begin}\njunk\n${problemEnd[0]}\nmore`),
        2,
        begin
      );
  });
});
