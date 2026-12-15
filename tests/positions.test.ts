import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, test } from 'node:test';

import {
  toggleHighlight,
  toggleShape
} from '@/components/interactions/Board/hooks/useBoardDrawing';
import {
  canShift,
  mirrorBoard,
  mirrorBoardUpDown,
  otherSide,
  reverseColours,
  rotateBoardHalf,
  rotateBoardLeft,
  rotateBoardRight,
  shiftBoard,
  swapColours,
  swappedCell,
  withoutRights
} from '@/components/interactions/Editor/boardTransforms';
import {
  applyProblem,
  readProblem
} from '@/components/interactions/FairySetup/problemModel';
import {
  normalizePositionInput,
  popeyeSummary,
  positionFormat,
  positionRowSpans,
  splitImportedPositions
} from '@/pages/AdvancedFENInputPage/utils/positionModel';
import { FAIRY_FAMILIES, FAIRY_WALKS } from '@/shared/constants/fairyCatalogue';
import {
  POPEYE_GOALS,
  POPEYE_TWIN_TEMPLATES,
  POPEYE_TWINNINGS
} from '@/shared/constants/popeyeLanguage';
import {
  compositionCaption,
  compositionCaptionLayout,
  compositionSummary,
  PRINT_CAPTION_KEY
} from '@/shared/utils/compositionCaption';
import { dropdownPlacement } from '@/shared/utils/dropdownPlacement';
import { namedCell } from '@/shared/utils/fairyCells';
import { parsePopeye } from '@/shared/utils/popeye';

import { memoryStorage, restoreStubs, stubGlobal } from './support/globals';

const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DOC = [
  'BeginProblem',
  'Author Test Author',
  'Pieces White Kc1 Qd1 Black Ka8',
  'Stipulation h#3',
  'Condition Circe',
  'Twin Move a8 a7',
  'Twin Exchange c1 d1',
  'EndProblem'
].join('\n');

const FAMILY_SIZES = [
  ['orthodox', 6],
  ['pawns', 5],
  ['leapers', 25],
  ['riders', 8],
  ['combined', 5],
  ['hoppers', 37],
  ['lions', 13],
  ['locusts', 5],
  ['bouncers', 6],
  ['spirals', 8],
  ['marine', 7],
  ['other', 37]
];

describe('position layout', () => {
  test('short positions pair up and an odd one fills its row', () => {
    assert.deepEqual(positionRowSpans([FEN, FEN, FEN]), [false, false, true]);
  });

  test('a Popeye document never shares a row with a short position', () => {
    assert.deepEqual(positionRowSpans([FEN, DOC, FEN]), [true, true, true]);
    assert.deepEqual(positionRowSpans([DOC, FEN, FEN, FEN]), [
      true,
      false,
      false,
      true
    ]);
  });

  test('a Popeye document under 90 characters still takes a full row', () => {
    assert.deepEqual(positionRowSpans(['BeginProblem\nEndProblem', FEN, FEN]), [
      true,
      false,
      false
    ]);
  });

  test('a position over 90 characters takes a full row, one at 90 does not', () => {
    const at = 'x'.repeat(90);
    assert.deepEqual(positionRowSpans([at, at]), [false, false]);
    assert.deepEqual(positionRowSpans([`${at}x`, at]), [true, true]);
  });
});

describe('position input', () => {
  test('line breaks stay in a Popeye document and go from a FEN', () => {
    assert.equal(normalizePositionInput(DOC), DOC);
    assert.equal(normalizePositionInput('8/8\n w - -'), '8/8 w - -');
  });

  test('a multi-line document keeps its author on its own line', () => {
    const author = parsePopeye(normalizePositionInput(DOC)).commands.find(
      ({ keyword }) => keyword === 'author'
    );
    assert.equal(author?.value, 'Test Author');
  });

  test('formats are told apart and empty text has none', () => {
    assert.equal(positionFormat(FEN), 'fen');
    assert.equal(positionFormat(DOC), 'popeye');
    assert.equal(positionFormat('   '), null);
  });

  test('imports split FEN lines and keep one Popeye problem whole', () => {
    assert.deepEqual(
      splitImportedPositions(`${FEN}\r\n\r\n8/8/8/8/8/8/8/8\n`),
      [FEN, '8/8/8/8/8/8/8/8']
    );
    assert.deepEqual(splitImportedPositions(DOC), [DOC]);
  });

  test('imports split a Popeye collection into its problems', () => {
    const problems = splitImportedPositions(
      'BeginProblem\nPieces White Kc1\nNextProblem\nPieces White Kd1\nEndProblem'
    );
    assert.equal(problems.length, 2);
    assert.match(problems[0]!, /Kc1/);
    assert.match(problems[1]!, /Kd1/);
  });

  test('an unterminated Popeye problem is kept whole', () => {
    const source = 'BeginProblem\nPieces White Kc1';
    assert.deepEqual(splitImportedPositions(source), [source]);
  });

  test('the summary reports the problem contents', () => {
    assert.deepEqual(popeyeSummary(DOC), {
      stipulation: 'h#3',
      conditions: ['Circe'],
      pieces: 3,
      twins: 2,
      language: 'EN'
    });
  });
});

describe('official Popeye coverage', () => {
  test('every walk belongs to exactly one family', () => {
    const codes = FAIRY_FAMILIES.flatMap((family) => family.codes);
    assert.equal(codes.length, 162);
    assert.deepEqual(
      [...codes].sort(),
      FAIRY_WALKS.map(({ code }) => code).sort()
    );
  });

  test('family sizes are pinned so a code cannot drift into Other', () => {
    assert.deepEqual(
      FAIRY_FAMILIES.map(({ id, codes }) => [id, codes.length]),
      FAMILY_SIZES
    );
  });

  test('the goals match the Popeye source table', () => {
    const source = execFileSync(
      'tar',
      [
        '-xzOf',
        'public/licenses/popeye/popeye-4.103-source.tar.gz',
        '--wildcards',
        '*/input/plaintext/goal.c'
      ],
      { encoding: 'utf8' }
    );
    const tokens = [...source.matchAll(/\{\s*"([^"]+)",\s*goal_/g)].map(
      (match) => match[1]
    );
    assert.deepEqual(
      POPEYE_GOALS.map(({ token }) => token).sort(),
      [...tokens].sort()
    );
  });

  test('every catalogue glyph matches piecenam.txt and no turn is 45 degrees', () => {
    const table = execFileSync(
      'tar',
      [
        '-xzOf',
        'public/licenses/popeye/popeye-4.103-source.tar.gz',
        '--wildcards',
        '*/piecenam.txt'
      ],
      { encoding: 'latin1' }
    );
    const types: Record<string, string> = {
      K: 'K',
      B: 'P',
      D: 'Q',
      S: 'N',
      T: 'R',
      L: 'B'
    };
    const turns: Record<string, string> = { R: '90', U: '180', L: '270' };
    const official = new Map(
      table
        .split('\n')
        .filter((line) => line.startsWith('/*'))
        .map((line) => {
          const cells = line.split('|');
          return [cells[6]?.trim().toUpperCase() ?? '', cells[1]?.trim() ?? ''];
        })
    );
    assert.deepEqual(
      FAIRY_WALKS.flatMap(({ code, glyph }) => {
        const cell = official.get(code) ?? '';
        const type = types[cell[0] ?? ''];
        const expected = type ? `${type}${turns[cell[1] ?? ''] ?? ''}` : '';
        return (glyph ?? '') === expected ? [] : [`${code}:${cell}:${glyph}`];
      }),
      ['O:BL:C']
    );
    assert.equal(
      FAIRY_WALKS.some(({ glyph }) => glyph?.includes('45')),
      false
    );
  });

  test('every official twinning has a template', () => {
    assert.deepEqual(Object.keys(POPEYE_TWIN_TEMPLATES), [...POPEYE_TWINNINGS]);
  });
});

describe('dropdown placement', () => {
  test('opens below when the content fits below', () => {
    assert.deepEqual(dropdownPlacement({ top: 100, bottom: 140 }, 200, 800), {
      side: 'below',
      available: 652,
      maxHeight: 200
    });
  });

  test('fits exactly below at the viewport edge margin', () => {
    assert.deepEqual(dropdownPlacement({ top: 500, bottom: 592 }, 200, 800), {
      side: 'below',
      available: 200,
      maxHeight: 200
    });
    assert.equal(
      dropdownPlacement({ top: 500, bottom: 593 }, 200, 800).side,
      'above'
    );
  });

  test('opens above when below is too small and above has more room', () => {
    assert.deepEqual(dropdownPlacement({ top: 600, bottom: 640 }, 300, 800), {
      side: 'above',
      available: 592,
      maxHeight: 300
    });
  });

  test('stays on the roomier side and caps the height when neither fits', () => {
    assert.deepEqual(dropdownPlacement({ top: 100, bottom: 140 }, 900, 800), {
      side: 'below',
      available: 652,
      maxHeight: 652
    });
    assert.deepEqual(dropdownPlacement({ top: 700, bottom: 740 }, 900, 800), {
      side: 'above',
      available: 692,
      maxHeight: 692
    });
  });

  test('the gap reduces both sides', () => {
    assert.deepEqual(
      dropdownPlacement({ top: 100, bottom: 140 }, 900, 800, 4),
      {
        side: 'below',
        available: 648,
        maxHeight: 648
      }
    );
  });
});

describe('composition summary', () => {
  const PROBLEM = [
    'BeginProblem',
    'Author Ann Composer',
    'Origin Probleemblad 2026',
    'Pieces White Kc1 Qd1 Ge4 Gf3 Black Ka8 Gd2 Neutral Gh1',
    'Condition Circe',
    'Condition Madrasi',
    'Stipulation h#3',
    'Zero Move e4 e3',
    'Twin Exchange c1 d1',
    'EndProblem'
  ].join('\n');

  test('the summary gives credits, goal, piece count, conditions and twins', () => {
    assert.deepEqual(compositionSummary(PROBLEM), {
      credits: ['Ann Composer', 'Probleemblad 2026'],
      stipulation: 'h#3',
      count: '(4+2+1)',
      conditions: ['Circe', 'Madrasi'],
      twins: ['Zero position: Move e4 e3', 'Twin: Exchange c1 d1'],
      remarks: []
    });
    assert.equal(compositionSummary(FEN), null);
  });

  test('one walk takes one line however many colours use it', () => {
    assert.deepEqual(compositionCaption(PROBLEM), [
      'Ann Composer',
      'Probleemblad 2026',
      'h#3 (4+2+1)',
      'Circe, Madrasi',
      'Zero position: Move e4 e3',
      'Twin: Exchange c1 d1',
      'Grasshopper (G): e4, f3; Black d2; Neutral h1'
    ]);
  });

  test('the print setting removes the caption and its height', () => {
    const storage = stubGlobal('localStorage', memoryStorage());
    assert.ok(compositionCaptionLayout(PROBLEM, 800).height > 0);
    storage.setItem(PRINT_CAPTION_KEY, 'false');
    assert.deepEqual(compositionCaptionLayout(PROBLEM, 800).lines, []);
    assert.equal(compositionCaptionLayout(PROBLEM, 800).height, 0);
    restoreStubs();
  });

  test('zero position survives reading and writing the problem fields', () => {
    const commands = [
      { keyword: 'zeroposition', value: 'Move e4 e3' },
      { keyword: 'twin', value: 'Rotate 90' }
    ];
    const fields = readProblem(JSON.stringify(commands));
    assert.equal(fields.metadata.twin, 'Zero Move e4 e3\nRotate 90');
    const applied = applyProblem(
      'BeginProblem\nPieces White Ke4\nEndProblem',
      fields
    );
    assert.ok(!applied.error);
    assert.deepEqual(
      parsePopeye(applied.value!).commands.filter(({ keyword }) =>
        ['zeroposition', 'twin'].includes(keyword)
      ),
      commands
    );
  });

  test('an unknown twinning is refused with the twin field named', () => {
    const fields = readProblem(JSON.stringify([]));
    const applied = applyProblem('BeginProblem\nPieces White Ke4\nEndProblem', {
      ...fields,
      metadata: { ...fields.metadata, twin: 'Move e4 e3\nblah e2' }
    });
    assert.deepEqual(applied.error, {
      field: 'twin',
      message:
        'Popeye does not recognise the twinning “blah”. Start each line with a twinning such as Move or Remove.'
    });
  });
});

describe('board transforms', () => {
  const sample = (): string[][] =>
    Array.from({ length: 8 }, () => Array<string>(8).fill(''));

  test('mirroring reverses every rank and twice returns the original', () => {
    const board = sample();
    board[7]![0] = 'R';
    board[0]![7] = 'k';
    const mirrored = mirrorBoard(board);
    assert.equal(mirrored[7]![7], 'R');
    assert.equal(mirrored[0]![0], 'k');
    assert.equal(mirrored[7]![0], '');
    assert.deepEqual(mirrorBoard(mirrored), board);
  });

  test('rotating left moves a1 to h1 and four turns restore the board', () => {
    const board = sample();
    board[7]![0] = 'R';
    board[0]![0] = 'k';
    const turned = rotateBoardLeft(board);
    assert.equal(turned[7]![7], 'R');
    assert.equal(turned[7]![0], 'k');
    assert.equal(turned[7]![0] === 'k' && turned[0]![0] === '', true);
    const back = rotateBoardLeft(
      rotateBoardLeft(rotateBoardLeft(rotateBoardLeft(board)))
    );
    assert.deepEqual(back, board);
  });

  test('colour swap handles standard, fairy and named pieces', () => {
    assert.equal(swappedCell('K'), 'k');
    assert.equal(swappedCell('p'), 'P');
    assert.equal(swappedCell(''), '');
    assert.equal(swappedCell('wQ90'), 'bQ90');
    assert.equal(swappedCell('bR'), 'wR');
    assert.equal(swappedCell('nQ'), 'nQ');
    assert.equal(swappedCell('w@G'), 'b@G');
    assert.equal(swappedCell('n@G'), 'n@G');
    assert.equal(
      swappedCell(namedCell('w', 'G', ['Royal'])),
      namedCell('b', 'G', ['Royal'])
    );
  });

  test('swapping the whole board twice returns the original', () => {
    const board = sample();
    board[0]![0] = 'k';
    board[7]![4] = 'wQ90';
    board[3]![3] = 'n@G';
    assert.deepEqual(swapColours(swapColours(board)), board);
    assert.equal(swapColours(board)[0]![0], 'K');
  });

  test('reversing colours twice returns the original board', () => {
    const board = sample();
    board[7]![0] = 'R';
    board[1]![4] = 'n@G';
    const reversed = reverseColours(board);
    assert.equal(reversed[0]![0], 'r');
    assert.equal(reversed[6]![4], 'n@G');
    assert.equal(reversed[7]![0], '');
    assert.deepEqual(reverseColours(reversed), board);
  });

  test('the other side keeps every remaining metadata field', () => {
    assert.equal(otherSide('b - - 4 17'), 'w - - 4 17');
    assert.equal(otherSide('w - - 0 1'), 'b - - 0 1');
  });

  test('castling and en passant rights are dropped but the rest is kept', () => {
    assert.equal(withoutRights('b KQkq e3 4 17'), 'b - - 4 17');
    assert.equal(withoutRights('w - - 0 1'), 'w - - 0 1');
    assert.equal(withoutRights(''), 'w - - 0 1');
    assert.equal(withoutRights('b'), 'b - - 0 1');
  });

  test('mirroring ranks moves a1 to a8 and twice returns the original', () => {
    const board = sample();
    board[7]![0] = 'R';
    board[0]![7] = 'k';
    const mirrored = mirrorBoardUpDown(board);
    assert.equal(mirrored[0]![0], 'R');
    assert.equal(mirrored[7]![7], 'k');
    assert.equal(mirrored[7]![0], '');
    assert.deepEqual(mirrorBoardUpDown(mirrored), board);
  });

  test('rotating right moves a1 to a8 and reverses a left turn', () => {
    const board = sample();
    board[7]![0] = 'R';
    board[0]![0] = 'k';
    const turned = rotateBoardRight(board);
    assert.equal(turned[0]![0], 'R');
    assert.equal(turned[0]![7], 'k');
    assert.deepEqual(rotateBoardLeft(turned), board);
    assert.deepEqual(rotateBoardRight(rotateBoardLeft(board)), board);
  });

  test('a half turn is two left turns and four turns restore the board', () => {
    const board = sample();
    board[7]![0] = 'R';
    board[0]![0] = 'k';
    board[4]![4] = 'wQ90';
    assert.deepEqual(
      rotateBoardHalf(board),
      rotateBoardLeft(rotateBoardLeft(board))
    );
    assert.deepEqual(
      rotateBoardRight(
        rotateBoardRight(rotateBoardRight(rotateBoardRight(board)))
      ),
      board
    );
  });

  test('canShift rejects a direction that would push a piece off the board', () => {
    const bottomLeft = sample();
    bottomLeft[7]![0] = 'R';
    assert.equal(canShift(bottomLeft, 'left'), false);
    assert.equal(canShift(bottomLeft, 'down'), false);
    assert.equal(canShift(bottomLeft, 'right'), true);
    assert.equal(canShift(bottomLeft, 'up'), true);

    const topRight = sample();
    topRight[0]![7] = 'k';
    assert.equal(canShift(topRight, 'right'), false);
    assert.equal(canShift(topRight, 'up'), false);
    assert.equal(canShift(topRight, 'left'), true);
    assert.equal(canShift(topRight, 'down'), true);

    assert.equal(canShift(sample(), 'left'), true);
  });

  test('shiftBoard moves every piece and leaves a blocked board untouched', () => {
    const board = sample();
    board[4]![3] = 'Q';
    board[3]![4] = 'nB';
    const shifted = shiftBoard(board, 'left');
    assert.equal(shifted[4]![2], 'Q');
    assert.equal(shifted[3]![3], 'nB');
    assert.equal(shifted[4]![3], '');
    assert.equal(shifted[3]![4], '');

    const blocked = sample();
    blocked[0]![0] = 'K';
    assert.equal(shiftBoard(blocked, 'left'), blocked);
    assert.equal(shiftBoard(blocked, 'up'), blocked);
  });

  test('fairy cells keep their colour and rotation through every transform', () => {
    const board = sample();
    board[0]![0] = 'wQ90';
    board[3]![5] = 'nB';
    board[5]![3] = 'bR180';

    const mirrored = mirrorBoard(board);
    assert.equal(mirrored[0]![7], 'wQ90');
    assert.equal(mirrored[3]![2], 'nB');
    assert.equal(mirrored[5]![4], 'bR180');

    const rotated = rotateBoardLeft(board);
    assert.equal(rotated[7]![0], 'wQ90');
    assert.equal(rotated[2]![3], 'nB');
    assert.equal(rotated[4]![5], 'bR180');

    const shifted = shiftBoard(board, 'right');
    assert.equal(shifted[0]![1], 'wQ90');
    assert.equal(shifted[3]![6], 'nB');
    assert.equal(shifted[5]![4], 'bR180');
  });

  test('named fairy pieces survive transforms and only coloured ones swap', () => {
    const royal = namedCell('w', 'G', ['Royal']);
    const neutral = namedCell('n', 'G', ['Royal']);
    const board = sample();
    board[0]![0] = royal;
    board[7]![7] = neutral;

    const mirrored = mirrorBoard(board);
    assert.equal(mirrored[0]![7], royal);
    assert.equal(mirrored[7]![0], neutral);
    assert.equal(swapColours(board)[0]![0], namedCell('b', 'G', ['Royal']));
    assert.equal(swapColours(board)[7]![7], neutral);
  });

  test('swapping keeps rotation and neutral marks unchanged', () => {
    assert.equal(swappedCell('bR180'), 'wR180');
    assert.equal(swappedCell('wC'), 'bC');
    assert.equal(swappedCell('bA90'), 'wA90');
    assert.equal(swappedCell('nT180'), 'nT180');
  });
});

describe('square and arrow marks', () => {
  const a: [number, number] = [3, 3];
  const b: [number, number] = [4, 4];

  test('a highlight toggles off on the second click', () => {
    const once = toggleHighlight([], a);
    assert.deepEqual(once, [{ square: a, brush: 'yellow' }]);
    assert.deepEqual(toggleHighlight(once, a), []);
  });

  test('a different brush replaces a highlight instead of removing it', () => {
    const once = toggleHighlight([], a);
    assert.deepEqual(toggleHighlight(once, a, 'red'), [
      { square: a, brush: 'red' }
    ]);
    assert.deepEqual(toggleHighlight(once, b), [
      { square: a, brush: 'yellow' },
      { square: b, brush: 'yellow' }
    ]);
  });

  test('an arrow toggles off, replaces on a new brush and keeps others', () => {
    const arrow = { from: a, to: b, brush: 'green' as const };
    const once = toggleShape([], arrow);
    assert.deepEqual(toggleShape(once, arrow), []);
    assert.deepEqual(toggleShape(once, { ...arrow, brush: 'red' }), [
      { ...arrow, brush: 'red' }
    ]);
    const reverse = { from: b, to: a, brush: 'green' as const };
    assert.deepEqual(toggleShape(once, reverse), [arrow, reverse]);
  });
});
