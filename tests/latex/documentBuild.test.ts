import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { MAX_POSITION_LENGTH } from 'problemist/fairy';

import { fenProblem, usableFen } from '@/modules/latex/project/fenCheck';
import {
  createDefaultProject,
  createPosition,
  parseBulkInput
} from '@/modules/latex/project/positions';
import {
  DEFAULT_SETTINGS,
  LATEX_STORAGE_KEY
} from '@/modules/latex/project/projectModel';
import { saveProject } from '@/modules/latex/project/projectStorage';
import {
  parseArrowList,
  parseSquareList,
  positionAnnotations
} from '@/views/latex/utils/boardPreview';
import { buildLatex } from '@/views/latex/utils/latexBuild';
import { latexRequirements } from '@/views/latex/utils/latexRequirements';
import {
  parseProjectFile,
  serializeProject
} from '@/views/latex/utils/projectFile';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

import { ENDGAME_FEN, START_FEN, startProject } from './latexFixtures';

describe('LaTeX project', () => {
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
});
