import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  createPosition,
  splitPopeyeCredits
} from '@/modules/latex/project/positions';
import { DEFAULT_SETTINGS } from '@/modules/latex/project/projectModel';
import {
  captionStyleOptions,
  effectiveCaptionStyle
} from '@/views/latex/utils/captionStyles';
import {
  captionContext,
  captionLayout
} from '@/views/latex/utils/previewCaption';

import { FEN } from './previewFixtures';

describe('LaTeX preview', () => {
  describe('LaTeX caption preview', () => {
    const position = createPosition(FEN, {
      author: 'Loyd, Sam; Shinkman, William A.',
      source: 'Chess Monthly, 1903',
      award: '1st Prize',
      stipulation: '#2',
      remark: 'Dedicated to X'
    });

    test('reads the mover, the pieces and the conditions of a position', () => {
      assert.deepEqual(
        captionContext(FEN.replace(' w ', ' b ')).toMove,
        'Black to move'
      );
      assert.deepEqual(captionContext('junk'), {
        valid: false,
        counts: null,
        toMove: 'White to move',
        composition: []
      });
      const problem = captionContext(
        'BeginProblem\nStipulation h#2\nCondition Circe\nPieces White Ke1 Black Ke8\nEndProblem'
      );
      assert.equal(problem.valid, true);
      assert.match(problem.composition.join('\n'), /Circe/);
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

    test('game and plain captions in both package families', () => {
      const game = {
        ...position,
        caption: 'Immortal',
        white: 'Anderssen',
        black: 'Kieseritzky',
        event: 'London',
        date: '1851',
        condition: 'Circe'
      };
      const board = {
        ...DEFAULT_SETTINGS,
        latexPackage: 'chessboard' as const
      };
      const context = captionContext(FEN);
      assert.deepEqual(
        captionLayout({ ...game, captionStyle: 'game' }, 3, board, context),
        {
          above: [
            ['heading', 'No. 3'],
            ['players', 'Anderssen – Kieseritzky'],
            ['event', 'London, 1851'],
            ['remark', 'Dedicated to X']
          ],
          left: 'Immortal',
          right: context.toMove,
          center: '',
          after: '',
          emphasis: true
        }
      );
      const plain = captionLayout(
        { ...game, captionStyle: 'plain' },
        3,
        { ...board, numbering: false },
        context
      );
      assert.deepEqual(
        [plain.above, plain.center, plain.after],
        [[['heading', '']], '#2', 'Circe']
      );
      const study = captionLayout(
        { ...game, captionStyle: 'study' },
        3,
        { ...board, pieceCount: false },
        context
      );
      assert.equal(study.center, '#2');
      const diagramGame = captionLayout(
        { ...game, captionStyle: 'game' },
        3,
        DEFAULT_SETTINGS,
        context
      );
      assert.deepEqual(diagramGame.above, [
        ['heading', '3'],
        ['source', 'Anderssen – Kieseritzky, London, 1851']
      ]);
      assert.equal(diagramGame.left, 'Immortal — Dedicated to X');
      const diagramPlain = captionLayout(
        { ...game, captionStyle: 'plain' },
        3,
        DEFAULT_SETTINGS,
        context
      );
      assert.deepEqual(
        [diagramPlain.above, diagramPlain.after],
        [[['heading', '3']], 'Circe']
      );
    });

    test('an unreadable position has no piece count', () => {
      const context = captionContext('not a fen');
      assert.deepEqual([context.valid, context.counts], [false, null]);
      assert.equal(
        captionLayout(position, 1, DEFAULT_SETTINGS, context).right,
        ''
      );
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

    test('joins repeated credits, skips blank ones and leaves oversized text in the problem', () => {
      const long = 'x'.repeat(501);
      const { fen, credits } = splitPopeyeCredits(
        `BeginProblem\nAuthor Loyd\nAuthor Shinkman\nRemark First\nRemark Second\nTitle ${long}\nAward 1st Prize\nOrigin \nPieces White Kf7 Qg6 Black Kh8\nEndProblem`
      );
      assert.deepEqual(credits, {
        author: 'Loyd; Shinkman',
        remark: 'First Second',
        award: '1st Prize'
      });
      assert.match(fen, new RegExp(`title ${long}`, 'i'));
      assert.doesNotMatch(fen, /author|remark|award/i);
    });

    test('a Popeye problem without credits is returned unchanged', () => {
      const source =
        'BeginProblem\nCondition Circe\nPieces White Kf7 Qg6 Black Kh8\nEndProblem';
      assert.deepEqual(splitPopeyeCredits(source), {
        fen: source,
        credits: {}
      });
    });
  });
});
