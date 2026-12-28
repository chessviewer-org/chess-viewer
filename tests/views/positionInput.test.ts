import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, test } from 'node:test';
import { FAIRY_FAMILIES, FAIRY_WALKS } from 'problemist/fairy';
import { parsePopeye } from 'problemist/popeye';
import {
  POPEYE_GOALS,
  POPEYE_TWIN_TEMPLATES,
  POPEYE_TWINNINGS
} from 'problemist/popeye';

import { dropdownPlacement } from '@/lib/platform/dropdownPlacement';
import {
  normalizePositionInput,
  popeyeSummary,
  positionFormat,
  positionRowSpans,
  readImportedPositions,
  splitImportedPositions
} from '@/views/advancedFen/utils/positionModel';

import { DOC, FAMILY_SIZES, FEN } from './positionFixtures';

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

  test('reads the problems of an Olive file and marks the broken ones empty', async () => {
    assert.deepEqual(
      await readImportedPositions(
        'set.olv',
        'algebraic: {white: [Ka1]}\n---\nalgebraic: {white: [Ka9]}'
      ),
      ['BeginProblem\nPieces White Ka1\nEndProblem', '']
    );
    assert.deepEqual(await readImportedPositions('a.txt', FEN), [FEN]);
  });
});
