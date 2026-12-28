import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { MAX_POSITION_LENGTH } from 'problemist/fairy';

import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import {
  deleteProject,
  listProjects,
  storeProject
} from '@/modules/latex/project/projectLibrary';
import {
  DEFAULT_SETTINGS,
  LONG_TEXT_LIMIT,
  TEXT_LIMIT
} from '@/modules/latex/project/projectModel';
import {
  BULK_FILE_MAX_BYTES,
  BULK_INPUT_LIMIT,
  readBulkFile
} from '@/views/latex/utils/bulkImport';
import { historyCandidates } from '@/views/latex/utils/historyCandidates';
import { boardWidthMm, estimateFit } from '@/views/latex/utils/layoutFit';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/views/latex/utils/projectFile';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs } from '@tests/support/globals';

describe('LaTeX studio', () => {
  const ENDGAME_FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

  describe('layout fit', () => {
    test('measures snippets against a standard article text width', () => {
      const fit = estimateFit({
        ...DEFAULT_SETTINGS,
        latexPackage: 'chessboard',
        mode: 'snippet',
        columns: 2
      });
      assert.equal(fit.fits, false);
      assert.equal(fit.maxColumns, 1);
    });

    test('reports a fitting layout', () => {
      const fit = estimateFit({
        ...DEFAULT_SETTINGS,
        latexPackage: 'chessboard',
        boardSize: 'tiny',
        showMover: false,
        columns: 3
      });
      assert.equal(fit?.fits, true);
      assert.equal(fit?.maxColumns, 4);
    });

    test('flags boards wider than their column and suggests a column count', () => {
      const fit = estimateFit({
        ...DEFAULT_SETTINGS,
        latexPackage: 'chessboard',
        boardSize: 'large',
        columns: 2
      });
      assert.equal(fit?.fits, false);
      assert.equal(fit?.maxColumns, 1);
    });

    test('reports zero columns when even one cannot hold the board', () => {
      const fit = estimateFit({
        ...DEFAULT_SETTINGS,
        latexPackage: 'chessboard',
        boardSize: 'large',
        paper: 'a5',
        marginMm: 50,
        columns: 1
      });
      assert.equal(fit?.fits, false);
      assert.equal(fit?.maxColumns, 0);
    });

    test('accounts for the side-to-move marker', () => {
      const base = { ...DEFAULT_SETTINGS, latexPackage: 'chessboard' as const };
      assert.ok(
        boardWidthMm({ ...base, showMover: true }) >
          boardWidthMm({ ...base, showMover: false })
      );
    });

    test('standalone figures use a fixed text width', () => {
      const a = estimateFit({
        ...DEFAULT_SETTINGS,
        mode: 'standalone',
        paper: 'a5'
      });
      const b = estimateFit({
        ...DEFAULT_SETTINGS,
        mode: 'standalone',
        paper: 'a4'
      });
      assert.equal(a?.cellMm, b?.cellMm);
    });
  });

  describe('position files', () => {
    test('rejects files too large before reading them', async () => {
      let reads = 0;
      const result = await readBulkFile({
        name: 'a.txt',
        size: BULK_FILE_MAX_BYTES + 1,
        text: async () => (reads++, '')
      });
      assert.equal(reads, 0);
      assert.equal(result.text, null);
    });

    test('reports unreadable files and text beyond the limit', async () => {
      assert.deepEqual(
        await readBulkFile({
          name: 'a.txt',
          size: 1,
          text: () => Promise.reject(new Error('io'))
        }),
        { text: null, error: 'That file could not be read.' }
      );
      const long = await readBulkFile({
        name: 'a.txt',
        size: 1,
        text: async () => 'x'.repeat(BULK_INPUT_LIMIT + 1)
      });
      assert.equal(long.text, null);
    });

    test('returns the text of a file within the limit', async () => {
      assert.deepEqual(
        await readBulkFile({
          name: 'a.txt',
          size: 31,
          text: async () => ENDGAME_FEN
        }),
        { text: ENDGAME_FEN, error: null }
      );
    });

    test('fits 100 maximum-length positions with credits', () => {
      assert.equal(BULK_INPUT_LIMIT, 100 * (MAX_POSITION_LENGTH + 3 * 503 + 1));
      assert.equal(BULK_FILE_MAX_BYTES, BULK_INPUT_LIMIT * 3);
    });
  });

  describe('history candidates', () => {
    test('keeps active, distinct, valid positions up to the limit', () => {
      const card = (id: number, fen: string, state?: 'archived') =>
        ({ id, fen, lastActiveAt: id, ...(state ? { state } : {}) }) as never;
      const picked = historyCandidates(
        [
          card(1, ENDGAME_FEN),
          card(2, ENDGAME_FEN),
          card(3, 'nonsense'),
          card(4, STARTING_FEN, 'archived'),
          card(5, STARTING_FEN),
          card(6, '8/8/8/3k4/8/4K3/3R4/8 w - - 0 1')
        ],
        2
      );
      assert.deepEqual(
        picked.map(({ id }: { id: number }) => id),
        [1, 5]
      );
    });
  });

  describe('project library', () => {
    afterEach(restoreStubs);

    test('keeps every project, newest first, and deletes on request', async () => {
      const fake = installFakeIndexedDb();
      const twin = createPosition(ENDGAME_FEN, { twins: 'b) wQd2 to c2' });
      const older = {
        ...createDefaultProject(),
        positions: [twin],
        selectedId: twin.id
      };
      const newer = {
        ...createDefaultProject(),
        positions: [createPosition(ENDGAME_FEN)]
      };
      await storeProject(older, 1);
      await storeProject(newer, 2);
      const listed = await listProjects();
      assert.deepEqual(
        listed.map(({ id, updatedAt }) => [id, updatedAt]),
        [
          [newer.id, 2],
          [older.id, 1]
        ]
      );
      assert.deepEqual(listed[1]?.project, older);
      await deleteProject(newer.id);
      assert.deepEqual(
        (await listProjects()).map(({ id }) => id),
        [older.id]
      );
      assert.equal(fake.rows('chessviewer-latex', 'projects').length, 1);
    });

    test('drops stored rows that do not describe their own project', async () => {
      const fake = installFakeIndexedDb();
      const valid = {
        ...createDefaultProject(),
        positions: [createPosition(ENDGAME_FEN)]
      };
      fake.seed('chessviewer-latex', 1, {
        projects: {
          keyPath: 'id',
          rows: [
            { id: valid.id, updatedAt: 5, project: valid },
            { id: 'other', updatedAt: 9, project: valid },
            { id: 'no-time', project: valid },
            { id: 'junk', updatedAt: 3, project: 'x' }
          ]
        }
      });
      assert.deepEqual(
        (await listProjects()).map(({ id }) => id),
        [valid.id]
      );
    });
  });

  describe('project files', () => {
    test('round-trips a project', () => {
      const project = createDefaultProject();
      const extra = createPosition(ENDGAME_FEN, {
        author: 'Loyd, Sam',
        twins: 'b) bKd5 to e5',
        condition: 'Circe',
        dedication: 'To J. Rice',
        after: 'after A. Kraemer',
        version: 'Version'
      });
      const full = {
        ...project,
        positions: [createPosition(ENDGAME_FEN), extra]
      };
      const restored = parseProjectFile(serializeProject(full));
      assert.equal(restored?.positions.length, 2);
      assert.deepEqual(restored?.positions[1], extra);
      assert.deepEqual(restored?.settings, full.settings);
    });

    test('a full project of 3-byte text still fits the file limit and reopens', () => {
      const wide = (limit: number) => '中'.repeat(limit);
      const textKeys = [
        'caption',
        'author',
        'source',
        'award',
        'stipulation',
        'remark',
        'dedication',
        'after',
        'version',
        'condition',
        'twins',
        'squares',
        'rings',
        'arrows',
        'white',
        'black',
        'event',
        'date'
      ] as const;
      const positions = Array.from({ length: 100 }, (_, index) => ({
        ...createPosition(wide(MAX_POSITION_LENGTH), {
          ...Object.fromEntries(textKeys.map((key) => [key, wide(TEXT_LIMIT)])),
          solution: wide(LONG_TEXT_LIMIT)
        }),
        id: `${wide(36)}${index}`
      }));
      const base = createDefaultProject();
      const project = {
        ...base,
        id: wide(60),
        positions,
        selectedId: positions[0]!.id,
        settings: {
          ...base.settings,
          title: wide(200),
          documentAuthor: wide(200)
        }
      };
      const text = serializeProject(project);
      assert.ok(
        new TextEncoder().encode(text).length <= PROJECT_FILE_MAX_BYTES
      );
      assert.deepEqual(parseProjectFile(text), project);
    });

    test('drops control characters and broken surrogates when saving', () => {
      const position = createPosition(ENDGAME_FEN, {
        author: 'Lo\u0000yd\u0007, Sam\uD800'
      });
      const saved = parseProjectFile(
        serializeProject({
          ...createDefaultProject(),
          positions: [position],
          selectedId: position.id
        })
      );
      assert.equal(saved?.positions[0]?.author, 'Loyd, Sam');
    });

    test('rejects text that is not a project', () => {
      for (const text of ['', 'nope', '[]', '{"positions":"x"}', '42']) {
        assert.equal(parseProjectFile(text), null);
      }
    });

    test('rejects oversized files', () => {
      assert.equal(
        parseProjectFile('x'.repeat(PROJECT_FILE_MAX_BYTES + 1)),
        null
      );
    });

    test('sanitises hostile values from a file', () => {
      const restored = parseProjectFile(
        JSON.stringify({
          positions: [{ fen: ENDGAME_FEN, squareColor: 'url(evil)' }],
          settings: { latexPackage: '../../x' }
        })
      );
      assert.equal(restored?.positions[0]?.squareColor, '#ffeb3b');
      assert.equal(
        restored?.settings.latexPackage,
        DEFAULT_SETTINGS.latexPackage
      );
    });
  });
});
