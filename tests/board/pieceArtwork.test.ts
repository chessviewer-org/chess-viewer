import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { FAIRY_WALKS } from '@/lib/chess/fairyCatalogue';
import { parseFEN } from '@/lib/chess/fenParser';
import { requestedPieceMap } from '@/lib/pieces/pieceRequest';

import {
  BASE_COLORS,
  FAIRY_DIR,
  FAIRY_ROTATIONS,
  fairyFileName,
  fairyPiecesForSet,
  NEUTRAL_COLOR,
  neutralPiece,
  PIECE_TYPES,
  rotatedPiece
} from '@scripts/fairy-pieces.mjs';

describe('requested piece artwork', () => {
  const STANDARD = ['K', 'Q', 'R', 'B', 'N', 'P'].flatMap((type) => [
    `w${type}`,
    `b${type}`
  ]);
  const keys = (request: Parameters<typeof requestedPieceMap>[0]) =>
    Object.keys(requestedPieceMap(request)).sort();
  const expected = (...extra: string[]) => [...STANDARD, ...extra].sort();
  const emptyBoard = () =>
    Array.from({ length: 8 }, () => Array<string>(8).fill(''));

  test('an empty request loads exactly the standard palette artwork', () => {
    assert.deepEqual(keys({}), expected());
  });

  test('imported positions add each used rotation and neutral symbol', () => {
    assert.deepEqual(
      keys({
        positions: [
          '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/8 b - - 12 34',
          '-B7/8/8/8/8/8/8/8 w - - 0 1'
        ]
      }),
      expected('nB', 'wB90', 'nR180', 'bQ270')
    );
  });

  test('diagram markers add only their used artwork', () => {
    assert.deepEqual(
      keys({ positions: 'C7/1x6/2-*2S5/3*3t4/4*1A3/5-*2d2/8/8 w - - 0 1' }),
      expected('wC', 'bX', 'nS', 'bT270', 'wA90', 'nD')
    );
  });

  test('the actual board stays authoritative while input is incomplete', () => {
    const board = parseFEN('-*3Q7/8/8/8/8/8/8/8 w - - 0 1');
    assert.deepEqual(keys({ board, positions: '-*' }), expected('nQ270'));
    assert.deepEqual(keys({ positions: '-*' }), expected());
  });

  test('the held piece loads without loading the rest of the catalogue', () => {
    const board = emptyBoard();
    board[0]![0] = 'n@WR';
    assert.deepEqual(
      keys({ board, selectedPiece: 'w@WR' }),
      expected('n@WR', 'w@WR')
    );
  });

  test('artwork identity ignores cell attributes and square order', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@WR~Royal';
    board[0]![1] = 'w@WR';
    assert.deepEqual(keys({ board }), expected('w@WR'));
    board[0]!.reverse();
    assert.deepEqual(keys({ board }), expected('w@WR'));
  });

  test('a walk without a Popeye glyph keeps its own turned piece as others join', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const alone = requestedPieceMap({ board })['w@B1'];
    assert.match(alone ?? '', /^w[KQRBNP](90|180|270)$/);
    board[0]![1] = 'b@B1';
    board[0]![2] = 'n@SK';
    board[0]![3] = 'w@B2';
    board[0]![4] = 'w@G';
    const map = requestedPieceMap({ board });
    assert.equal(map['w@B1'], alone);
    assert.equal(map['b@B1'], `b${alone!.slice(1)}`);
    const shapes = ['w@B1', 'n@SK', 'w@B2'].map((key) => map[key]!.slice(1));
    assert.equal(new Set(shapes).size, 3);
    assert.ok(!shapes.includes('Q180'));
  });

  test('selecting any walk leaves every piece on the board unchanged', () => {
    const board = emptyBoard();
    ['w@B1', 'n@SK', 'b@B2', 'w@WR', 'b@GL', 'w@KO'].forEach((cell, file) => {
      board[0]![file] = cell;
    });
    const before = requestedPieceMap({ board });
    const onBoard = Object.keys(before).filter((key) => key.includes('@'));
    assert.equal(onBoard.length, 6);
    const moved = FAIRY_WALKS.flatMap(({ code }) =>
      ['w', 'b', 'n'].flatMap((color) => {
        const after = requestedPieceMap({
          board,
          selectedPiece: `${color}@${code}`
        });
        return onBoard
          .filter((key) => after[key] !== before[key])
          .map((key) => `${color}@${code} moved ${key}`);
      })
    );
    assert.deepEqual(moved, []);
  });

  test('a selected walk takes a free shape and keeps it once placed', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const onBoard = requestedPieceMap({ board })['w@B1']!;
    const selected = requestedPieceMap({ board, selectedPiece: 'b@SK' })[
      'b@SK'
    ]!;
    assert.match(selected, /^b[KQRBNP](90|180|270)$/);
    assert.notEqual(selected.slice(1), onBoard.slice(1));
    board[0]![1] = 'b@SK';
    assert.equal(requestedPieceMap({ board })['b@SK'], selected);
    assert.equal(requestedPieceMap({ board })['w@B1'], onBoard);
  });

  test('selecting a walk already on the board reuses its shape', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const onBoard = requestedPieceMap({ board })['w@B1']!;
    const map = requestedPieceMap({ board, selectedPiece: 'b@B1' });
    assert.equal(map['b@B1'], `b${onBoard.slice(1)}`);
    assert.equal(map['w@B1'], onBoard);
    assert.equal(requestedPieceMap({ board })['w@B1'], onBoard);
  });

  test('a named piece yields its shape only to a piece whose shape is fixed', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const own = requestedPieceMap({ board })['w@B1']!.slice(1);
    board[0]![1] = `b${own}`;
    const moved = requestedPieceMap({ board })['w@B1']!.slice(1);
    assert.notEqual(moved, own);
    board[0]![2] = 'n@SK';
    assert.equal(requestedPieceMap({ board })['w@B1'], `w${moved}`);
  });

  test('a newly placed walk takes a shape no piece on the board uses', () => {
    const shapes = ['K', 'Q', 'R', 'B', 'N', 'P'].flatMap((type) =>
      ['90', '180', '270'].map((turn) => `${type}${turn}`)
    );
    const board = emptyBoard();
    shapes
      .filter((shape) => shape !== 'P270')
      .forEach((shape, index) => {
        board[Math.floor(index / 8)]![index % 8] = `b${shape}`;
      });
    board[7]![7] = 'w@TH';
    assert.equal(requestedPieceMap({ board })['w@TH'], 'wP270');
  });
});

describe('generated fairy pieces', () => {
  const PIECE_ROOT = join(import.meta.dirname, '..', '..', 'public', 'piece');

  const FAIRY_ROOT = join(PIECE_ROOT, '..', FAIRY_DIR);

  const SETS = readdirSync(PIECE_ROOT).filter(
    (name) =>
      name !== FAIRY_DIR && statSync(join(PIECE_ROOT, name)).isDirectory()
  );

  const SAMPLE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect id="a" class="x" width="10" height="10"/></svg>';

  function embedded(svg: string): string[] {
    return [...svg.matchAll(/href="data:image\/svg\+xml;base64,([^"]+)"/g)].map(
      (match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8')
    );
  }

  describe('fairy piece builders', () => {
    test('a rotated piece embeds the original and rotates about the centre', () => {
      const svg = rotatedPiece(SAMPLE, 90);
      assert.match(
        svg,
        /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100"/
      );
      assert.match(svg, /transform="rotate\(90 50 50\)"/);
      assert.deepEqual(embedded(svg), [SAMPLE]);
    });

    test('a neutral piece clips the white half left and the black half right', () => {
      const svg = neutralPiece('<svg>W</svg>', '<svg>B</svg>');
      assert.deepEqual(embedded(svg), ['<svg>W</svg>', '<svg>B</svg>']);
      assert.match(
        svg,
        /<clipPath id="left"><rect width="50" height="100"\/><\/clipPath>/
      );
      assert.match(
        svg,
        /<clipPath id="right"><rect x="50" width="50" height="100"\/><\/clipPath>/
      );
      assert.doesNotMatch(svg, /rotate\(/);
    });

    test('embedding keeps each copy isolated so ids and classes cannot collide', () => {
      const svg = neutralPiece(SAMPLE, SAMPLE);
      assert.doesNotMatch(svg, /id="a"|class="x"/);
    });

    test('file names follow colour, piece and clockwise rotation', () => {
      assert.equal(fairyFileName('w', 'Q'), 'wQ.svg');
      assert.equal(fairyFileName('b', 'N', 90), 'bN90.svg');
      assert.equal(fairyFileName(NEUTRAL_COLOR, 'K', 180), 'nK180.svg');
    });
  });

  describe('generated fairy piece files', () => {
    const expectedNames = [
      ...PIECE_TYPES.flatMap((type) =>
        BASE_COLORS.flatMap((color) =>
          FAIRY_ROTATIONS.map((rotation) =>
            fairyFileName(color, type, rotation)
          )
        )
      ),
      ...PIECE_TYPES.flatMap((type) =>
        [0 as const, ...FAIRY_ROTATIONS].map((rotation) =>
          fairyFileName(NEUTRAL_COLOR, type, rotation)
        )
      )
    ];

    test('every set ships its 60 fairy variants in fairypiece/<set>', () => {
      assert.equal(expectedNames.length, 60);
      for (const set of SETS) {
        const files = new Set(readdirSync(join(FAIRY_ROOT, set)));
        for (const name of expectedNames) {
          assert.ok(files.has(name), `${FAIRY_DIR}/${set}/${name} is missing`);
        }
      }
    });

    test('every set directory holds nothing but its 12 base pieces', () => {
      for (const set of SETS) {
        const files = readdirSync(join(PIECE_ROOT, set));
        assert.equal(
          files.length,
          12,
          `${set} should only contain its twelve base pieces`
        );
      }
    });

    test('every file is up to date with its source pieces', () => {
      for (const set of SETS) {
        const setDir = join(PIECE_ROOT, set);
        const fairyDir = join(FAIRY_ROOT, set);
        const generated = fairyPiecesForSet((name: string) =>
          readFileSync(join(setDir, name), 'utf8')
        );
        for (const [name, svg] of generated) {
          assert.equal(
            readFileSync(join(fairyDir, name), 'utf8'),
            svg,
            `${FAIRY_DIR}/${set}/${name} is stale — run pnpm pieces:fairy`
          );
        }
      }
    });
  });
});
