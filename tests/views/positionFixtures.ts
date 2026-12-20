export const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const DOC = [
  'BeginProblem',
  'Author Test Author',
  'Pieces White Kc1 Qd1 Black Ka8',
  'Stipulation h#3',
  'Condition Circe',
  'Twin Move a8 a7',
  'Twin Exchange c1 d1',
  'EndProblem'
].join('\n');

export const FAMILY_SIZES = [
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
