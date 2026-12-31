import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildAnalysisInput,
  compositionStipulation,
  DEFAULT_ANALYSIS_SETTINGS
} from 'problemist/popeye';

import { ALL_POPEYE_SOLUTIONS } from '@/lib/engines/core/limits';
import type { PreviewMove } from '@/lib/engines/core/types';
import {
  popeyeLines,
  sortPopeyeLines
} from '@/modules/analysis/session/popeyeLines';

import {
  countLines,
  helpmates,
  inCheck,
  isMated,
  placePieces,
  selfmateKeys
} from '@tests/support/mateOracle';
import { solvePopeye } from '@tests/support/popeye';

import '@tests/support/domEnvironment';

interface Diagram {
  white: string;
  black: string;
}

async function solve(
  stipulation: string,
  { white, black }: Diagram,
  ...options: string[]
) {
  const source = [
    'BeginProblem',
    `Stipulation ${stipulation}`,
    ...options,
    `Pieces White ${white}`,
    `Pieces Black ${black}`,
    'EndProblem'
  ].join('\n');
  const asked = compositionStipulation(source);
  assert.equal(asked, stipulation);
  const { output, moves } = await solvePopeye(
    buildAnalysisInput(source, asked, {
      ...DEFAULT_ANALYSIS_SETTINGS,
      solutions: ALL_POPEYE_SOLUTIONS
    })
  );
  return sortPopeyeLines(popeyeLines(output, moves), source, asked);
}

const plain = ({ text }: PreviewMove) => {
  const [, from, to, promoted] =
    /([a-h][1-8])[-*]([a-h][1-8])(=[QRBS])?/.exec(text) ?? [];
  return `${from}${to}${promoted ?? ''}`;
};

const squaresAfter = ({ board }: PreviewMove) =>
  [...board]
    .reverse()
    .flat()
    .map((piece) => piece.replace('N', 'S').replace('n', 's') || '.')
    .join('');

const MOVE_COUNTS = [
  {
    name: 'the start of a game',
    white: 'Ra1 Sb1 Bc1 Qd1 Ke1 Bf1 Sg1 Rh1 Pa2 Pb2 Pc2 Pd2 Pe2 Pf2 Pg2 Ph2',
    black: 'Ra8 Sb8 Bc8 Qd8 Ke8 Bf8 Sg8 Rh8 Pa7 Pb7 Pc7 Pd7 Pe7 Pf7 Pg7 Ph7',
    side: 'white',
    counts: [20, 400, 8902]
  },
  {
    name: 'a position full of promotions',
    white: 'Ke2 Sf1 Sh1 Pa7 Pb7 Pc7',
    black: 'Kd7 Sa8 Sc8 Pf2 Pg2 Ph2',
    side: 'black',
    counts: [24, 496, 9483]
  }
] as const;

const HELPMATES = [
  {
    stipulation: 'h#1.5',
    white: 'Kf6 Rb2',
    black: 'Kh8 Pa7',
    solutions: [
      'f6f7 a7a5 b2h2',
      'f6f7 a7a6 b2h2',
      'f6f7 h8h7 b2h2',
      'f6g6 a7a5 b2b8',
      'f6g6 a7a6 b2b8',
      'f6g6 h8g8 b2b8'
    ]
  },
  {
    stipulation: 'h#2',
    white: 'Kb4 Rg8 Bh6',
    black: 'Kb7 Pe6 Pg6',
    solutions: ['b7a6 b4c5 a6a5 g8a8']
  },
  {
    stipulation: 'h#2',
    white: 'Kc7 Pd7',
    black: 'Ka7 Pg2 Sb8',
    solutions: [
      'a7a8 d7d8=Q g2g1=B d8b8',
      'a7a8 d7d8=Q g2g1=Q d8b8',
      'a7a8 d7d8=Q g2g1=R d8b8',
      'a7a8 d7d8=Q g2g1=S d8b8',
      'g2g1=B d7d8=Q a7a8 d8b8',
      'g2g1=Q d7d8=Q a7a8 d8b8',
      'g2g1=R d7d8=Q a7a8 d8b8',
      'g2g1=S d7d8=Q a7a8 d8b8'
    ]
  },
  {
    stipulation: 'h#2',
    white: 'Kc7 Pd7',
    black: 'Ka7 Pb5 Ra8',
    solutions: [
      'a8b8 d7d8=Q a7a8 d8b8',
      'a8c8 d7c8=Q b5b4 c8b7',
      'a8c8 d7c8=R a7a6 c8a8',
      'a8e8 d7e8=Q a7a6 e8a8',
      'a8e8 d7e8=Q b5b4 e8a4',
      'a8e8 d7e8=R a7a6 e8a8'
    ]
  }
] as const;

const CAGE = 'Ka1 Pa2 Pb2 Qe3';

const SELFMATES = [
  {
    stipulation: 's#1',
    white: `${CAGE} Rb7 Rf2`,
    black: 'Kg1 Re5 Pb3',
    key: 'e3e1',
    play: ['1.Qe3-e1 + !', '1...Re5*e1 #']
  },
  {
    stipulation: 's#2',
    white: `${CAGE} Rb7 Rc2`,
    black: 'Kf1 Re5 Pb3',
    key: 'c2f2',
    play: ['1.Rc2-f2 + !', '1...Kf1-g1', '2.Qe3-e1 +', '2...Re5*e1 #']
  },
  {
    stipulation: 's#2',
    white: `${CAGE} Rb5 Rc2`,
    black: 'Kf1 Rc7 Pb6',
    key: 'e3e2',
    play: ['1.Qe3-e2 + !', '1...Kf1-g1', '2.Rc2-c1 +', '2...Rc7*c1 #']
  },
  {
    stipulation: 's#3',
    white: `${CAGE} Rc8 Rc2`,
    black: 'Kf1 Rc3 Ph7',
    key: 'c2f2',
    play: [
      '1.Rc2-f2 + !',
      '1...Kf1-g1',
      '2.Rc8-g8 +',
      '2...Kg1-h1',
      '3.Qe3-c1 +',
      '3...Rc3*c1 #'
    ]
  }
] as const;

describe('the full search the solver is compared with', () => {
  for (const { name, white, black, side, counts } of MOVE_COUNTS)
    test(`plays the published number of moves from ${name}`, () => {
      const board = placePieces(white, black);
      assert.deepEqual(
        counts.map((_, index) => countLines(board, side, index + 1)),
        counts
      );
    });

  test('places pieces on a board of 64 squares', () => {
    assert.equal(
      placePieces('Ka1 Ph2', 'Kh8 Pa7'),
      `K${'.'.repeat(14)}P${'.'.repeat(32)}p${'.'.repeat(14)}k`
    );
  });

  test('judges every position once and remembers the verdict', () => {
    const [{ white, black }] = SELFMATES;
    const board = placePieces(white, black);
    const known = new Map<string, boolean>();
    assert.deepEqual(selfmateKeys(board, 1, known), ['e3e1']);
    assert.equal(known.size, countLines(board, 'white', 1));
    assert.deepEqual(
      [...known].filter(([, forced]) => forced).map(([position]) => position),
      [`1${placePieces('Ka1 Pa2 Pb2 Qe1 Rb7 Rf2', 'Kg1 Re5 Pb3')}`]
    );
  });

  test('promotes only on the last rank', () => {
    const board = placePieces('Kd4 Ph6', 'Kd7 Pa3');
    assert.deepEqual(
      [countLines(board, 'white', 1), countLines(board, 'black', 1)],
      [9, 9]
    );
  });
});

describe('helpmates solved by the real Popeye', () => {
  for (const { stipulation, solutions, ...diagram } of HELPMATES)
    test(`${stipulation} ${diagram.white} / ${diagram.black} has exactly the solutions a full search finds`, async () => {
      const board = placePieces(diagram.white, diagram.black);
      const plies = Number(stipulation.slice(2)) * 2;
      assert.equal(inCheck(board, plies % 2 === 0 ? 'white' : 'black'), false);
      const { shown, counts } = await solve(stipulation, diagram);
      const found = shown.map(({ moves }) => moves.map(plain).join(' '));
      assert.deepEqual(found.sort(), solutions);
      assert.deepEqual(helpmates(board, plies), solutions);
      assert.deepEqual(counts, {
        solutions: solutions.length,
        tries: 0,
        setPlay: 0
      });
      assert.deepEqual(
        shown.map(({ moves }) => isMated(squaresAfter(moves.at(-1)!), 'black')),
        solutions.map(() => true)
      );
    });

  test('every solution is found however many there are', async () => {
    const diagram = { white: 'Kc7 Pb7 Pb5', black: 'Ka7 Pa6 Ra8' };
    const board = placePieces(diagram.white, diagram.black);
    const { shown, counts } = await solve('h#2', diagram);
    const found = shown.map(({ moves }) => moves.map(plain).join(' '));
    const short = helpmates(board, 2);
    const full = helpmates(board, 4);
    assert.deepEqual([short.length, full.length], [6, 64]);
    assert.deepEqual(found.sort(), [...short, ...full].sort());
    assert.equal(counts.solutions, 6 + 64);
  });

  test('one move too few leaves no solution', async () => {
    const [, diagram] = HELPMATES;
    const { shown, counts } = await solve('h#1', diagram);
    assert.deepEqual(
      helpmates(placePieces(diagram.white, diagram.black), 2),
      []
    );
    assert.deepEqual(shown, []);
    assert.deepEqual(counts, { solutions: 0, tries: 0, setPlay: 0 });
  });
});

describe('selfmates solved by the real Popeye', () => {
  for (const { stipulation, key, play, ...diagram } of SELFMATES)
    test(`${stipulation} ${diagram.white} / ${diagram.black} has the one key a full search finds`, async () => {
      const board = placePieces(diagram.white, diagram.black);
      assert.equal(inCheck(board, 'black'), false);
      const { shown, counts } = await solve(stipulation, diagram);
      assert.deepEqual(counts, { solutions: 1, tries: 0, setPlay: 0 });
      const [line] = shown;
      assert.deepEqual(line!.moves.map(plain), [key]);
      assert.deepEqual(selfmateKeys(board, Number(stipulation.slice(2))), [
        key
      ]);
      assert.deepEqual(
        [line!.key, ...line!.variations.map(({ text }) => text.trim())],
        play
      );
      const end = squaresAfter(line!.variations.at(-1)!.moves.at(-1)!);
      assert.deepEqual(
        [isMated(end, 'white'), isMated(end, 'black')],
        [true, false]
      );
    });

  test('one move too few leaves no key', async () => {
    const [, diagram] = SELFMATES;
    const { shown, counts } = await solve('s#1', diagram);
    assert.deepEqual(
      selfmateKeys(placePieces(diagram.white, diagram.black), 1),
      []
    );
    assert.deepEqual(shown, []);
    assert.deepEqual(counts, { solutions: 0, tries: 0, setPlay: 0 });
  });

  test('tries follow the key, are refuted and are not solutions', async () => {
    const [, diagram] = SELFMATES;
    const { shown, counts } = await solve('s#2', diagram, 'Option Try');
    assert.deepEqual(counts, { solutions: 1, tries: 4, setPlay: 0 });
    assert.deepEqual(
      shown.map(({ key, variations }) => [key, variations.at(-1)!.text.trim()]),
      [
        ['1.Rc2-f2 + !', '2...Re5*e1 #'],
        ['1.Rc2-c1 + ?', '1...Kf1-g2 !'],
        ['1.Qe3-c1 + ?', '1...Re5-e1 !'],
        ['1.Qe3-g1 + ?', '1...Kf1*g1 !'],
        ['1.Rb7-f7 + ?', '1...Re5-f5 !']
      ]
    );
  });
});
