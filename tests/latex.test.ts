import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import {
  BULK_FILE_MAX_BYTES,
  BULK_INPUT_LIMIT,
  readBulkFile
} from '@/pages/LatexPage/utils/bulkImport';
import {
  captionStyleOptions,
  effectiveCaptionStyle
} from '@/pages/LatexPage/utils/captionStyles';
import { historyCandidates } from '@/pages/LatexPage/utils/historyCandidates';
import {
  addPositions,
  type BoardPreviewPosition,
  boardPreviewPosition,
  buildLatex,
  createDefaultProject,
  createPosition,
  DEFAULT_SETTINGS,
  fenProblem,
  importIncoming,
  LATEX_STORAGE_KEY,
  LONG_TEXT_LIMIT,
  parseArrowList,
  parseBulkInput,
  parseSquareList,
  positionAnnotations,
  previewDataUri,
  sanitizeProject,
  saveProject,
  splitPopeyeCredits,
  TEXT_LIMIT,
  usableFen
} from '@/pages/LatexPage/utils/latexProject';
import { latexRequirements } from '@/pages/LatexPage/utils/latexRequirements';
import { tokenizeLatexLine } from '@/pages/LatexPage/utils/latexSyntax';
import { boardWidthMm, estimateFit } from '@/pages/LatexPage/utils/layoutFit';
import {
  captionContext,
  captionLayout
} from '@/pages/LatexPage/utils/previewCaption';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/pages/LatexPage/utils/projectFile';
import {
  deleteProject,
  listProjects,
  storeProject
} from '@/pages/LatexPage/utils/projectLibrary';
import { MAX_POSITION_LENGTH } from '@/shared/utils/fenParser';

import { installFakeIndexedDb } from './support/fakeIndexedDb';
import { restoreStubs, stubGlobal } from './support/globals';
import { pieceSetGlyphs } from './support/previewGlyphs';

describe('LaTeX project', () => {
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const ENDGAME_FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

  const startProject = () =>
    addPositions(createDefaultProject(), [createPosition(START_FEN)]);

  describe('project persistence', () => {
    afterEach(restoreStubs);

    test('reports a failed write and allows retrying the current project', () => {
      let fail = true;
      const writes: Array<[string, string]> = [];
      stubGlobal('window', {
        localStorage: {
          setItem(key: string, value: string) {
            if (fail) throw new Error('Temporary storage failure');
            writes.push([key, value]);
          }
        }
      });
      const project = createDefaultProject();
      assert.equal(saveProject(project), false);
      assert.deepEqual(writes, []);
      fail = false;
      assert.equal(saveProject(project), true);
      assert.equal(writes.length, 1);
      assert.equal(writes[0]![0], LATEX_STORAGE_KEY);
      assert.deepEqual(JSON.parse(writes[0]![1]), project);
    });
  });

  describe('square and arrow parsing', () => {
    test('accepts separators, lowercases and de-duplicates squares', () => {
      assert.deepEqual(parseSquareList('E4, d5;e4  f7'), {
        squares: ['e4', 'd5', 'f7'],
        invalid: []
      });
    });

    test('reports invalid squares without dropping the valid ones', () => {
      assert.deepEqual(parseSquareList('e4 z9 a0'), {
        squares: ['e4'],
        invalid: ['z9', 'a0']
      });
    });

    test('parses arrows written with or without a separator', () => {
      assert.deepEqual(parseArrowList('e2-e4 g1f3 b1>c3').arrows, [
        { from: 'e2', to: 'e4' },
        { from: 'g1', to: 'f3' },
        { from: 'b1', to: 'c3' }
      ]);
    });

    test('rejects malformed and zero-length arrows', () => {
      assert.deepEqual(parseArrowList('e2-e2 e2 x1-y2').invalid, [
        'e2-e2',
        'e2',
        'x1-y2'
      ]);
    });
  });

  describe('FEN checks', () => {
    test('accepts a full FEN and a bare placement field', () => {
      assert.equal(usableFen(START_FEN), START_FEN);
      assert.ok(usableFen('8/8/8/3k4/8/4K3/3Q4/8'));
      assert.equal(fenProblem(START_FEN), null);
    });

    test('rejects empty and malformed FEN with a reason', () => {
      assert.equal(usableFen(''), null);
      assert.equal(usableFen('garbage'), null);
      assert.equal(fenProblem(''), 'FEN is empty');
      assert.ok(fenProblem('8/8/8'));
    });
  });

  describe('annotations', () => {
    test('maps the text fields to highlights and arrows with colours', () => {
      const position = createPosition(START_FEN, {
        squares: 'e4',
        rings: 'f7',
        arrows: 'e2-e4',
        squareColor: '#112233',
        ringColor: '#445566',
        arrowColor: '#778899'
      });
      assert.deepEqual(positionAnnotations(position), {
        highlights: [
          { square: 'e4', color: '#112233', style: 'fill' },
          { square: 'f7', color: '#445566', style: 'ring' }
        ],
        arrows: [{ from: 'e2', to: 'e4', color: '#778899' }]
      });
    });
  });

  describe('buildLatex', () => {
    test('starts with an empty project that has nothing to build', () => {
      const project = createDefaultProject();
      assert.deepEqual(project.positions, []);
      assert.equal(project.selectedId, '');
      const result = buildLatex(project);
      assert.equal(result.code, '');
      assert.deepEqual(result.skipped, []);
      assert.equal(result.error, 'Add at least one valid position.');
    });

    test('builds a document from a project with one position', () => {
      const { code, error, skipped } = buildLatex(startProject());
      assert.equal(error, null);
      assert.equal(skipped.length, 0);
      assert.match(code, /\\documentclass/);
      assert.match(code, /\\fen\[16\+16\]/);
    });

    test('reopened projects use package print defaults and discard square colour settings', () => {
      const project = startProject();
      for (const latexPackage of ['diagram', 'skak', 'chessboard'] as const) {
        const settings = { ...project.settings, latexPackage };
        const restored = parseProjectFile(
          JSON.stringify({
            ...project,
            settings: {
              ...settings,
              lightSquare: '#c9e4f5',
              darkSquare: '#4a90a4',
              squarePattern: 'solid'
            }
          })
        );
        assert.ok(restored);
        assert.deepEqual(restored.settings, settings);
        const { code, error } = buildLatex(restored);
        assert.equal(error, null);
        assert.equal(code, buildLatex({ ...project, settings }).code);
        assert.doesNotMatch(code, /cvLightSquare|cvDarkSquare|\\patchcmd/);
        assert.deepEqual(
          latexRequirements(restored.settings).packages,
          latexRequirements(settings).packages
        );
        assert.doesNotMatch(
          latexRequirements(restored.settings).install,
          /xcolor|etoolbox/
        );
        const saved = JSON.parse(serializeProject(restored));
        assert.deepEqual(saved.settings, settings);
      }
    });

    test('skips invalid positions and reports why', () => {
      const project = startProject();
      const broken = createPosition('nonsense');
      const result = buildLatex({
        ...project,
        positions: [project.positions[0]!, broken]
      });
      assert.equal(result.error, null);
      assert.equal(result.skipped.length, 1);
      assert.equal(result.skipped[0]?.id, broken.id);
      assert.equal(result.skipped[0]?.index, 1);
      assert.equal((result.code.match(/\\begin\{diagram\}/g) ?? []).length, 1);
    });

    test('fails with a clear message when nothing is valid', () => {
      const project = createDefaultProject();
      const result = buildLatex({
        ...project,
        positions: [createPosition('nonsense')]
      });
      assert.equal(result.code, '');
      assert.match(result.error ?? '', /at least one valid position/);
    });

    test('carries package, layout and metadata into the markup', () => {
      const project = createDefaultProject();
      const position = createPosition(ENDGAME_FEN, {
        author: 'Loyd, Sam',
        stipulation: '#2',
        solution: '1.Qd2-c3!',
        squares: 'e4'
      });
      const result = buildLatex({
        ...project,
        positions: [position],
        selectedId: position.id,
        settings: {
          ...DEFAULT_SETTINGS,
          latexPackage: 'chessboard',
          columns: 1,
          title: 'Collection'
        }
      });
      assert.match(result.code, /\\usepackage\{chessboard\}/);
      assert.match(result.code, /backfields=\{e4\}/);
      assert.match(result.code, /\\title\{Collection\}/);
      assert.match(result.code, /\\section\*\{Solutions\}/);
    });

    test('prints twins, condition, dedication, after and version for composers', () => {
      const position = createPosition(ENDGAME_FEN, {
        author: 'Loyd, Sam',
        stipulation: '#2',
        twins: 'b) bKe8 to e7',
        condition: 'Circe',
        dedication: 'To J. Rice',
        after: 'after A. Kraemer',
        version: 'Version by the author'
      });
      const { code, error } = buildLatex({
        ...startProject(),
        positions: [position],
        selectedId: position.id
      });
      assert.equal(error, null);
      const body = code.slice(code.indexOf('\\begin{diagram}'));
      assert.equal(
        body.slice(0, body.indexOf('\\fen[')).trim(),
        [
          '\\begin{diagram}',
          '\\author{Loyd, Sam}',
          '\\dedication{To J. Rice}',
          '\\version{Version by the author}',
          '\\after{after A. Kraemer}',
          '\\condition{Circe}',
          '\\twins{b) bKe8 to e7}',
          '\\stipulation{\\#2}'
        ].join('\n')
      );
    });
  });

  describe('bulk input', () => {
    test('reads FEN with optional author, source and stipulation', () => {
      const parsed = parseBulkInput(
        `${ENDGAME_FEN} | Loyd, Sam | Chess Monthly | #2\n\nnot a fen\n${START_FEN}`
      );
      assert.equal(parsed.length, 2);
      assert.equal(parsed[0]?.author, 'Loyd, Sam');
      assert.equal(parsed[0]?.source, 'Chess Monthly');
      assert.equal(parsed[0]?.stipulation, '#2');
      assert.equal(parsed[1]?.fen, START_FEN);
    });

    test('skips entries longer than a position may be', () => {
      const oversized = [
        'BeginProblem',
        `Remark ${'x'.repeat(MAX_POSITION_LENGTH)}`,
        'Pieces White Ke1 Black Ke8',
        'EndProblem'
      ].join('\n');
      const parsed = parseBulkInput(`${oversized}\n${ENDGAME_FEN}`);
      assert.deepEqual(
        parsed.map((p) => p.fen),
        [ENDGAME_FEN]
      );
    });

    test('splits hostile input in linear time', () => {
      const unclosed = 'BeginProblem\n'.repeat(40_000);
      const started = performance.now();
      assert.deepEqual(parseBulkInput(unclosed), []);
      assert.ok(performance.now() - started < 1000);
    });

    test('reads Popeye blocks and FEN lines from one paste', () => {
      const parsed = parseBulkInput(
        `BeginProblem\nAuthor Rice, John\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem\n${ENDGAME_FEN} | Loyd, Sam`
      );
      assert.deepEqual(
        parsed.map((p) => [p.author, p.stipulation]),
        [
          ['Rice, John', 'h#2'],
          ['Loyd, Sam', '']
        ]
      );
    });

    test('gives every position a unique id', () => {
      const parsed = parseBulkInput(`${START_FEN}\n${START_FEN}\n${START_FEN}`);
      assert.equal(new Set(parsed.map((p) => p.id)).size, 3);
    });
  });

  describe('project sanitising', () => {
    test('falls back to the empty default project for junk', () => {
      for (const junk of [null, 'x', 5, [], {}, { positions: 'no' }]) {
        assert.equal(sanitizeProject(junk).positions.length, 0);
      }
    });

    test('keeps valid positions and repairs unsafe values', () => {
      const project = sanitizeProject({
        selectedId: 'missing',
        positions: [
          { id: 'a', fen: START_FEN, squareColor: 'javascript:alert(1)' },
          { id: 'a', fen: ENDGAME_FEN, author: 'x'.repeat(9000) },
          { nope: true }
        ],
        settings: {
          latexPackage: 'evil',
          columns: 99,
          fontSize: 13,
          marginMm: -4,
          lightSquare: 'white',
          darkSquare: '#abc',
          numbering: 'yes'
        }
      });
      assert.equal(project.positions.length, 2);
      assert.notEqual(project.positions[0]?.id, project.positions[1]?.id);
      assert.equal(project.selectedId, project.positions[0]?.id);
      assert.equal(project.positions[0]?.squareColor, '#ffeb3b');
      assert.equal(project.positions[1]?.author.length, 500);
      assert.deepEqual(project.settings, DEFAULT_SETTINGS);
    });
  });

  describe('importing positions', () => {
    test('keeps an explicitly added starting position when importing another diagram', () => {
      const project = startProject();
      const incoming = [createPosition(ENDGAME_FEN)];
      const merged = importIncoming(project, incoming);
      assert.equal(merged.positions.length, 2);
      assert.equal(merged.positions[0], project.positions[0]);
      assert.equal(merged.positions[1]?.fen, ENDGAME_FEN);
      assert.equal(merged.selectedId, incoming[0]?.id);
    });

    test('appends to a project that already has work in it', () => {
      const base = startProject();
      const edited = {
        ...base,
        positions: [{ ...base.positions[0]!, author: 'Loyd, Sam' }]
      };
      const merged = importIncoming(edited, [createPosition(ENDGAME_FEN)]);
      assert.equal(merged.positions.length, 2);
    });

    test('does not add a position that is already in the project', () => {
      const base = startProject();
      const edited = {
        ...base,
        positions: [{ ...base.positions[0]!, author: 'Loyd, Sam' }]
      };
      const merged = importIncoming(edited, [createPosition(START_FEN)]);
      assert.equal(merged.positions.length, 1);
      assert.equal(merged.selectedId, edited.positions[0]?.id);
    });

    test('addPositions selects the first new position', () => {
      const base = startProject();
      const added = [createPosition(ENDGAME_FEN), createPosition(START_FEN)];
      const merged = addPositions(base, added);
      assert.equal(merged.positions.length, 3);
      assert.equal(merged.selectedId, added[0]?.id);
    });
  });

  describe('syntax tokens', () => {
    test('splits commands, keys and brackets', () => {
      const tokens = tokenizeLatexLine('\\chessboard[setfen=8/8]');
      assert.deepEqual(
        tokens.map((t) => [t.kind, t.text]),
        [
          ['command', '\\chessboard'],
          ['bracket', '['],
          ['key', 'setfen'],
          ['text', '=8/8'],
          ['bracket', ']']
        ]
      );
    });

    test('treats escaped symbols as commands and reassembles the line', () => {
      const line = '\\textbf{\\#2}\\quad (16+16)';
      const tokens = tokenizeLatexLine(line);
      assert.ok(tokens.some((t) => t.kind === 'command' && t.text === '\\#'));
      assert.equal(tokens.map((t) => t.text).join(''), line);
    });
  });

  describe('requirements', () => {
    test('includes pict2e in the install command when composition markers need it', () => {
      const project = {
        ...createDefaultProject(),
        positions: [createPosition('C7/8/8/8/8/8/8/K6k w - - 0 1')]
      };
      const built = buildLatex(project);
      assert.equal(built.error, null);
      assert.match(built.code, /\\usepackage\{pict2e\}/);
      const requirements = latexRequirements(project.settings, built.code);
      assert.ok(requirements.packages.includes('pict2e'));
      assert.ok(requirements.install.split(' ').includes('pict2e'));
      assert.equal(
        latexRequirements(DEFAULT_SETTINGS).packages.includes('pict2e'),
        false
      );
    });

    test('lists the TeX packages each configuration needs', () => {
      assert.deepEqual(
        latexRequirements({ ...DEFAULT_SETTINGS, mode: 'document' }).packages,
        ['chess-problem-diagrams', 'geometry']
      );
      assert.deepEqual(
        latexRequirements({
          ...DEFAULT_SETTINGS,
          latexPackage: 'skak',
          mode: 'standalone'
        }).packages,
        ['skak', 'standalone']
      );
      assert.deepEqual(
        latexRequirements({
          ...DEFAULT_SETTINGS,
          latexPackage: 'chessboard',
          mode: 'snippet'
        }).packages,
        ['chessboard']
      );
    });

    test('builds the install and compile commands', () => {
      const requirements = latexRequirements(DEFAULT_SETTINGS);
      assert.equal(
        requirements.install,
        'tlmgr install chess-problem-diagrams geometry bartel-chess-fonts pgf xstring'
      );
      assert.equal(
        latexRequirements({
          ...DEFAULT_SETTINGS,
          latexPackage: 'skak',
          mode: 'standalone'
        }).install,
        'tlmgr install skak standalone chessfss lambda-lists skaknew varwidth'
      );
      assert.equal(requirements.compile('book'), 'pdflatex book.tex');
    });
  });

  describe('appending positions', () => {
    test('appends without replacing an existing starting-position diagram or its annotations', () => {
      const base = startProject();
      base.positions[0]!.caption = 'Keep this board';
      base.positions[0]!.squares = 'e4';
      const first = addPositions(base, [createPosition(ENDGAME_FEN)]);
      assert.equal(first.positions.length, 2);
      assert.equal(first.positions[0], base.positions[0]);
      assert.equal(first.positions[1]?.fen, ENDGAME_FEN);
      const second = addPositions(first, [createPosition(ENDGAME_FEN)]);
      assert.equal(second.positions.length, 3);
    });

    test('never grows past 100 positions', () => {
      const base = createDefaultProject();
      const many = Array.from({ length: 150 }, () =>
        createPosition(ENDGAME_FEN)
      );
      assert.equal(addPositions(base, many).positions.length, 100);
      assert.equal(
        parseBulkInput(Array(150).fill(ENDGAME_FEN).join('\n')).length,
        100
      );
    });
  });

  describe('caption styles', () => {
    const GAME_FEN =
      'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 4 4';

    test('new projects use the problem layout', () => {
      assert.equal(createDefaultProject().settings.captionStyle, 'problem');
    });

    test('passes game fields and a per-diagram style to the generator', () => {
      const project = {
        ...createDefaultProject(),
        positions: [
          createPosition(GAME_FEN, {
            white: 'Kasparov',
            black: 'Topalov',
            event: 'Wijk aan Zee',
            date: '1999',
            captionStyle: 'game'
          })
        ],
        settings: { ...DEFAULT_SETTINGS, latexPackage: 'chessboard' as const }
      };
      const { code } = buildLatex(project);
      assert.match(code, /Kasparov -- Topalov/);
      assert.match(code, /Wijk aan Zee, 1999/);
      assert.match(code, /Black to move/);
    });

    test('keeps valid styles and drops unknown ones when sanitising', () => {
      const project = sanitizeProject({
        positions: [
          { fen: GAME_FEN, captionStyle: 'game', white: 'Tal' },
          { fen: GAME_FEN, captionStyle: 'fancy' }
        ],
        settings: { captionStyle: 'study' }
      });
      assert.equal(project.settings.captionStyle, 'study');
      assert.equal(project.positions[0]?.captionStyle, 'game');
      assert.equal(project.positions[0]?.white, 'Tal');
      assert.equal(project.positions[1]?.captionStyle, null);
    });

    test('opens projects saved before caption styles existed', () => {
      const project = sanitizeProject({
        positions: [{ fen: GAME_FEN, author: 'Loyd' }],
        settings: {}
      });
      assert.equal(project.settings.captionStyle, 'problem');
      assert.equal(project.positions[0]?.captionStyle, null);
      assert.equal(project.positions[0]?.event, '');
    });
  });
});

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
        size: BULK_FILE_MAX_BYTES + 1,
        text: async () => (reads++, '')
      });
      assert.equal(reads, 0);
      assert.equal(result.text, null);
    });

    test('reports unreadable files and text beyond the limit', async () => {
      assert.deepEqual(
        await readBulkFile({
          size: 1,
          text: () => Promise.reject(new Error('io'))
        }),
        { text: null, error: 'That file could not be read.' }
      );
      const long = await readBulkFile({
        size: 1,
        text: async () => 'x'.repeat(BULK_INPUT_LIMIT + 1)
      });
      assert.equal(long.text, null);
    });

    test('returns the text of a file within the limit', async () => {
      assert.deepEqual(
        await readBulkFile({ size: 31, text: async () => ENDGAME_FEN }),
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
        author: 'Lo\u0000yd\u0007, Sam\ud800'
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

describe('LaTeX preview', () => {
  function decoded(image: string | null): string {
    assert.ok(image);
    return decodeURIComponent(image.slice(image.indexOf(',') + 1));
  }

  const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

  const OPTIONS = { size: 240, showAnnotations: true };

  const GLYPHS = pieceSetGlyphs('cburnett');

  describe('LaTeX board preview inputs', () => {
    test('keeps metadata outside the memoized board props', () => {
      const position = createPosition(FEN, {
        squares: 'e4',
        rings: 'f7',
        arrows: 'e2-e4'
      });
      const edited = {
        ...position,
        author: 'Loyd',
        source: 'Collection',
        caption: 'A new title',
        solution: '1.Qd3!',
        captionStyle: 'study' as const,
        stipulation: '#2',
        remark: 'Another remark'
      };

      assert.deepEqual(
        boardPreviewPosition(position),
        boardPreviewPosition(edited)
      );
      assert.equal(
        previewDataUri(position, OPTIONS, GLYPHS),
        previewDataUri(boardPreviewPosition(edited), OPTIONS, GLYPHS)
      );
    });

    test('retains every field that changes the printed board', () => {
      const position = createPosition(FEN, {
        squares: 'e4',
        rings: 'f7',
        arrows: 'e2-e4'
      });
      const original = previewDataUri(
        boardPreviewPosition(position),
        OPTIONS,
        GLYPHS
      );
      const changes: BoardPreviewPosition = {
        fen: '8/8/8/3k4/8/4K3/2Q5/8 w - - 0 1',
        flipped: true,
        squares: 'd5',
        rings: 'e6',
        arrows: 'd2-d4',
        squareColor: '#112233',
        ringColor: '#445566',
        arrowColor: '#778899'
      };
      for (const key of Object.keys(
        changes
      ) as (keyof BoardPreviewPosition)[]) {
        const changed = boardPreviewPosition({
          ...position,
          [key]: changes[key]
        });
        assert.notEqual(
          previewDataUri(changed, OPTIONS, GLYPHS),
          original,
          key
        );
      }
    });

    test('does not include marks in plain thumbnails', () => {
      const position = createPosition(FEN);
      const edited = {
        ...position,
        squares: 'd5',
        rings: 'f7',
        arrows: 'e2-e4',
        squareColor: '#112233'
      };
      const options = { size: 40, showAnnotations: false };
      assert.equal(
        previewDataUri(position, options, GLYPHS),
        previewDataUri(boardPreviewPosition(edited), options, GLYPHS)
      );
    });

    test('retains neutral, rotated and named fairy pieces', () => {
      const fens = [
        '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/8 b - - 12 34',
        'BeginProblem Pieces White Ka1 Ga4 Black Kh8 Neutral LIe4 EndProblem'
      ];
      for (const fen of fens) {
        const position = createPosition(fen, { flipped: true });
        const image = previewDataUri(
          boardPreviewPosition(position),
          OPTIONS,
          GLYPHS
        );
        assert.ok(image, fen);
        assert.equal(image, previewDataUri(position, OPTIONS, GLYPHS));
        const svg = decodeURIComponent(image.slice(image.indexOf(',') + 1));
        assert.match(svg, /<svg/);
        assert.match(svg, /clipPath/);
      }
    });

    test('keeps invalid diagrams out of the image renderer', () => {
      assert.equal(
        previewDataUri(
          boardPreviewPosition(createPosition('invalid')),
          OPTIONS,
          GLYPHS
        ),
        null
      );
    });

    test('draws hatching, board base and halos as seamless vectors', () => {
      const position = createPosition(FEN, { squares: 'd5', arrows: 'd2-d4' });
      for (const fen of [FEN, '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/K6k b - - 0 1']) {
        const svg = decoded(
          previewDataUri({ ...position, fen }, OPTIONS, GLYPHS)
        );
        assert.doesNotMatch(
          svg,
          /<pattern|fill="url\(#cv-hatch\)"|<filter|url\(#cv-halo\)/
        );
        assert.match(
          svg,
          /<rect x="1" y="1" width="240" height="240" fill="#ffffff"\/>/
        );
        assert.equal(svg.match(/<clipPath id="cv-hatch">/g)?.length, 1);
        assert.equal(
          svg.match(
            /<rect x="[\d.]+" y="[\d.]+" width="30" height="30" fill="#ffffff"\/>/g
          ),
          null
        );
        assert.ok(
          svg.indexOf('clip-path="url(#cv-hatch)"') < svg.indexOf('<svg x=')
        );
        assert.match(svg, /class="cv-halo"/);
        for (const [, width] of svg.matchAll(/<rect [^>]*width="([\d.]+)"/g))
          assert.ok(
            Number(width) <= 242,
            `rect wider than the board: ${width}`
          );
      }
    });

    test('keeps thumbnail boards white with grey dark squares', () => {
      for (const fen of [FEN, '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/K6k b - - 0 1']) {
        const svg = decoded(
          previewDataUri(
            createPosition(fen),
            { ...OPTIONS, size: 120, thumbnail: true },
            GLYPHS
          )
        );
        assert.doesNotMatch(svg, /id="cv-hatch"|class="cv-halo"/);
        assert.match(svg, /<rect[^>]*fill="#ffffff"/);
        assert.equal(svg.match(/<rect[^>]*fill="#d9d9d9"/g)?.length, 32);
      }
    });
  });

  describe('LaTeX preview pieces', () => {
    test('draw every piece with the selected global set', () => {
      const merida = pieceSetGlyphs('merida');
      for (const fen of [FEN, '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/K6k b - - 0 1']) {
        const position = createPosition(fen);
        const cburnett = decoded(previewDataUri(position, OPTIONS, GLYPHS));
        assert.match(cburnett, /M22\.5 11\.63/, fen);
        assert.doesNotMatch(cburnett, /viewBox="0 0 50 50"/, fen);
        const other = decoded(previewDataUri(position, OPTIONS, merida));
        assert.match(other, /viewBox="0 0 50 50"/, fen);
        assert.match(other, /id="cv-wK-a"/, fen);
        assert.doesNotMatch(other, /M22\.5 11\.63/, fen);
      }
    });

    test('thicken piece outlines only on small boards', () => {
      const position = createPosition(FEN);
      const thumb = decoded(
        previewDataUri(position, { size: 104, showAnnotations: false }, GLYPHS)
      );
      assert.match(
        thumb,
        /<\/title><style>svg svg svg \[stroke="#000"\]\{stroke-width:2\.08px\}<\/style>/
      );
      assert.doesNotMatch(
        decoded(
          previewDataUri(position, { size: 320, showAnnotations: true }, GLYPHS)
        ),
        /<style>svg svg svg/
      );
    });
  });

  describe('LaTeX caption preview', () => {
    const position = createPosition(FEN, {
      author: 'Loyd, Sam; Shinkman, William A.',
      source: 'Chess Monthly, 1903',
      award: '1st Prize',
      stipulation: '#2',
      remark: 'Dedicated to X'
    });

    test('follows diagram.sty: authors above, stipulation left, count right', () => {
      const layout = captionLayout(
        position,
        1,
        DEFAULT_SETTINGS,
        captionContext(FEN)
      );
      assert.deepEqual(layout.above, [
        ['heading', '1'],
        ['author-0', 'Sam Loyd'],
        ['author-1', 'William A. Shinkman'],
        ['source', 'Chess Monthly, 1903'],
        ['award', '1st Prize']
      ]);
      assert.equal(layout.left, '#2');
      assert.equal(layout.right, '(2+1)');
      assert.equal(layout.after, 'Dedicated to X');
      assert.equal(layout.emphasis, false);
    });

    test('shows lineage and dedication above, condition and twins below', () => {
      const composed = {
        ...position,
        after: 'after A. Kraemer',
        version: 'Version',
        dedication: 'To J. Rice',
        condition: 'Circe',
        twins: 'b) bKh8 to g8'
      };
      const layout = captionLayout(
        composed,
        1,
        DEFAULT_SETTINGS,
        captionContext(FEN)
      );
      assert.deepEqual(layout.above, [
        ['heading', '1'],
        ['author-0', 'Sam Loyd'],
        ['author-1', 'William A. Shinkman'],
        ['after', 'after A. Kraemer'],
        ['version', 'Version'],
        ['source', 'Chess Monthly, 1903'],
        ['award', '1st Prize'],
        ['dedication', 'To J. Rice']
      ]);
      assert.equal(layout.after, 'Circe\nb) bKh8 to g8\nDedicated to X');
      const board = captionLayout(
        composed,
        1,
        { ...DEFAULT_SETTINGS, latexPackage: 'chessboard' },
        captionContext(FEN)
      );
      assert.equal(board.after, 'Circe\nb) bKh8 to g8');
    });

    test('keeps count left and stipulation right for board packages', () => {
      const layout = captionLayout(
        position,
        1,
        { ...DEFAULT_SETTINGS, latexPackage: 'chessboard' },
        captionContext(FEN)
      );
      assert.equal(layout.above[0]?.[1], 'No. 1');
      assert.equal(layout.left, '(2+1)');
      assert.equal(layout.right, '#2');
      assert.equal(layout.emphasis, true);
    });

    test('offers only caption styles the diagram package prints differently', () => {
      assert.deepEqual(
        captionStyleOptions('diagram').map(({ value }) => value),
        ['problem', 'game', 'plain']
      );
      assert.equal(captionStyleOptions('chessboard').length, 5);
      assert.equal(effectiveCaptionStyle('diagram', 'study'), 'problem');
      assert.equal(effectiveCaptionStyle('skak', 'study'), 'study');
    });

    test('moves Popeye credits into caption fields and keeps conditions', () => {
      const { fen, credits } = splitPopeyeCredits(
        'BeginProblem\nAuthor Loyd, Sam\nOrigin Chess Monthly\nStipulation #3\nStipulation #2\nCondition Circe\nPieces White Kf7 Qg6 Black Kh8\nEndProblem'
      );
      assert.deepEqual(credits, {
        author: 'Loyd, Sam',
        source: 'Chess Monthly',
        stipulation: '#2'
      });
      assert.match(fen, /condition Circe/i);
      assert.doesNotMatch(fen, /author|origin|stipulation/i);
      assert.deepEqual(splitPopeyeCredits(FEN), { fen: FEN, credits: {} });
    });
  });
});
