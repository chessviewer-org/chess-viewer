import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { AVAILABLE_PIECE_SETS } from '@/lib/pieces/pieceSets';
import {
  canEmbed,
  EMBED_SIZES,
  type EmbedBoard,
  embedCode,
  readEmbedAddress
} from '@/modules/embed/embedAddress';

const FEN = '4k3/8/8/8/8/8/4P3/4K3 b - e3 3 12';
const PLACEMENT = '4k3/8/8/8/8/8/4P3/4K3';
const BOARD: EmbedBoard = {
  fen: FEN,
  flipped: true,
  light: '#EEEED2',
  dark: '#769656',
  pieces: 'merida',
  shapes: new Map()
};

const problemOf = (search: string) => readEmbedAddress(search).problem;
const addressIn = (code: string) => {
  const [, src = ''] = /src="([^"]*)"/.exec(code) ?? [];
  return src.replaceAll('&amp;', '&');
};

describe('the code for another website', () => {
  test('keeps the published address format', () => {
    assert.equal(
      embedCode(BOARD, 480, 'https://board.test'),
      '<iframe src="https://board.test/embed?fen=4k3%2F8%2F8%2F8%2F8%2F8%2F4P3%2F4K3+b+-+e3+3+12&amp;orientation=black&amp;light=EEEED2&amp;dark=769656&amp;pieces=merida" width="480" height="480" style="border:0;max-width:100%;height:auto;aspect-ratio:1" loading="lazy" title="Chess position"></iframe>'
    );
  });

  test('offers three sizes and writes the chosen one', () => {
    assert.deepEqual(EMBED_SIZES, [320, 480, 640]);
    for (const size of EMBED_SIZES)
      assert.ok(
        embedCode(BOARD, size, 'https://board.test').includes(
          ` width="${size}" height="${size}" `
        )
      );
  });

  test('is read back as the same board for every piece set and side', () => {
    for (const { id } of AVAILABLE_PIECE_SETS)
      for (const flipped of [true, false]) {
        const board = { ...BOARD, pieces: id, flipped };
        const { search } = new URL(
          addressIn(embedCode(board, 320, 'https://board.test'))
        );
        assert.deepEqual(readEmbedAddress(search), { board });
      }
  });
});

describe('the address of an embedded board', () => {
  test('needs only a position and completes its missing fields', () => {
    assert.deepEqual(readEmbedAddress(`?fen=${PLACEMENT}`), {
      board: {
        fen: `${PLACEMENT} w - - 0 1`,
        flipped: false,
        light: '#f0d9b5',
        dark: '#b58863',
        pieces: 'cburnett',
        shapes: new Map()
      }
    });
  });

  test('ignores parts it does not know and spaces around the position', () => {
    assert.equal(
      readEmbedAddress(`?utm_source=blog&fen=%20${PLACEMENT}%20`).board?.fen,
      `${PLACEMENT} w - - 0 1`
    );
  });

  test('explains a missing or broken position', () => {
    const missing =
      'The address has no position. Add a FEN after “?fen=” or a Popeye problem after “?popeye=”.';
    assert.equal(problemOf(''), missing);
    assert.equal(problemOf('?fen=%20'), missing);
    assert.equal(
      problemOf('?fen=8/8'),
      'The position is not valid: Board must have 8 ranks.'
    );
    assert.equal(
      problemOf('?fen=8/8/7/8/8/8/8/8'),
      'The position is not valid: Rank 3 has 7 squares.'
    );
    assert.equal(
      problemOf('?popeye=BeginProblem'),
      'The position is not valid: A Popeye diagram starts with BeginProblem and ends with EndProblem.'
    );
    assert.equal(
      problemOf(`?fen=${PLACEMENT}+x`),
      "The position is not valid: Invalid active color 'x'."
    );
    assert.equal(
      problemOf('?fen=8/8/8/3z4/8/8/8/8'),
      'The position is not valid: Invalid piece character: z.'
    );
  });

  test('explains a wrong option instead of guessing', () => {
    const wrong = (option: string) => problemOf(`?fen=${PLACEMENT}&${option}`);
    const orientation = 'The orientation must be “white” or “black”.';
    for (const value of ['', 'Black', 'flipped'])
      assert.equal(wrong(`orientation=${value}`), orientation);
    for (const value of ['', 'fff', '%23f0d9b5', 'f0d9b', 'red', 'f0d9b5;x']) {
      assert.equal(
        wrong(`light=${value}`),
        'The light square color must be six hexadecimal digits, such as f0d9b5.'
      );
      assert.equal(
        wrong(`dark=${value}`),
        'The dark square color must be six hexadecimal digits, such as b58863.'
      );
    }
    const sets = AVAILABLE_PIECE_SETS.map(({ id }) => id).join(', ');
    for (const value of ['', 'Merida', '../../x'])
      assert.equal(
        wrong(`pieces=${value}`),
        `The piece set must be one of: ${sets}.`
      );
  });
});

describe('a fairy problem', () => {
  const problem =
    'BeginProblem\nStipulation h#2\nCondition Circe\nPieces White Ke1 CYa1 Black Ke8 Neutral Gd5\nEndProblem';
  const board = {
    ...BOARD,
    fen: problem,
    shapes: new Map([
      ['CY', 'Q90'],
      ['LB', 'R270']
    ])
  };

  test('travels whole in its own part, with the shapes of letter pieces', () => {
    const query = new URL(
      addressIn(embedCode(board, 320, 'https://board.test'))
    ).searchParams;
    assert.equal(query.get('fen'), null);
    assert.equal(query.get('shapes'), 'CY-Q90.LB-R270');
    const read = readEmbedAddress(`?${query.toString()}`).board;
    assert.deepEqual(read?.shapes, board.shapes);
    for (const line of ['h#2', 'Circe', 'CYa1', 'Gd5'])
      assert.ok(read?.fen.includes(line), read?.fen);
  });

  test('may be written as a fairy FEN', () => {
    assert.equal(
      readEmbedAddress('?fen=8/8/8/3*1N4/8/8/8/8').board?.fen.split(' ')[0],
      '8/8/8/3*1N4/8/8/8/8'
    );
  });

  test('explains shapes it cannot read', () => {
    for (const shapes of [
      'CY',
      'CY-Q',
      'CY-Q45',
      'cy-Q90',
      'CY-Q90.',
      'CY-Q90,LB-R90'
    ])
      assert.equal(
        problemOf(`?fen=${PLACEMENT}&shapes=${shapes}`),
        'The shapes must be written like CY-Q90.LB-R90.',
        shapes
      );
  });
});

test('code is offered only for a valid position that fits in an address', () => {
  const offered = (fen: string) =>
    canEmbed({ ...BOARD, fen }, 'https://board.test');
  assert.equal(offered(FEN), true);
  assert.equal(offered(''), false);
  assert.equal(offered(`${PLACEMENT} w KK - 0 1`), false);
  const titled = (length: number) =>
    `BeginProblem\nTitle ${'a'.repeat(length)}\nPieces White Ke1 Black Ke8\nEndProblem`;
  const room =
    8000 -
    addressIn(
      embedCode({ ...BOARD, fen: titled(1) }, 320, 'https://board.test')
    ).length;
  assert.equal(offered(titled(1 + room)), true);
  assert.equal(offered(titled(2 + room)), false);
});
