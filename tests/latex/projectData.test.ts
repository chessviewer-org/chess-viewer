import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  createDefaultProject,
  createPosition,
  parseBulkInput
} from '@/modules/latex/project/positions';
import { DEFAULT_SETTINGS } from '@/modules/latex/project/projectModel';
import { sanitizeProject } from '@/modules/latex/project/projectStorage';
import { buildLatex } from '@/views/latex/utils/latexBuild';
import { latexRequirements } from '@/views/latex/utils/latexRequirements';
import { tokenizeLatexLine } from '@/views/latex/utils/latexSyntax';
import { addPositions, importIncoming } from '@/views/latex/utils/projectMerge';

import { ENDGAME_FEN, START_FEN, startProject } from './latexFixtures';

describe('LaTeX project', () => {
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
      const long = sanitizeProject({
        positions: [{ id: 'i'.repeat(41), fen: START_FEN }]
      });
      assert.equal(long.positions[0]?.id, 'i'.repeat(40));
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
