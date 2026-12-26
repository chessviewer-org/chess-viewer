import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePgnGames, pgnContinuation } from 'problemist/pgn';
import { positionFen } from 'problemist/rules';

import { importPgn } from '@/views/latex/utils/pgnImport';

const options = { mode: 'mainline', includeInitial: false } as const;
const final = (text: string) =>
  importPgn(text, { mode: 'final', includeInitial: false });

test('PGN replays real legal moves and imports game credits and comments', () => {
  const result = importPgn(
    '[White "Alice"]\n[Black "Bob"]\n[Event "Cup"]\n[Site "Baku"]\n[Date "2026.11.20"]\n\n1.e4 e5 2.Nf3 Nc6 {Development} *',
    options
  );
  assert.equal(result.error, '');
  assert.equal(result.positions.length, 4);
  const position = result.positions[3]!;
  assert.equal(
    position.fen,
    'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3'
  );
  assert.deepEqual(
    [
      position.white,
      position.black,
      position.event,
      position.source,
      position.date,
      position.remark
    ],
    ['Alice', 'Bob', 'Cup', 'Baku', '2026.11.20', 'Development']
  );
});

test('variations fork before the replaced move and preserve nested comments and annotations', () => {
  const source = '1.e4! {King pawn} (1.d4 $1 d5 (1...Nf6 {Indian})) e5 2.Nf3 *';
  const game = parsePgnGames(source)[0]!;
  assert.equal(game.root.children.length, 2);
  assert.equal(game.root.children[1]!.position.board[4]![3], 'P');
  assert.equal(game.root.children[1]!.position.board[4]![4], '');
  assert.equal(game.root.children[1]!.children.length, 2);
  const rewritten = pgnContinuation(game.root);
  const parsed = parsePgnGames(rewritten + ' *')[0]!;
  assert.equal(pgnContinuation(parsed.root), rewritten);
  assert.match(rewritten, /\{King pawn\}/);
  assert.match(rewritten, /\$1/);
  assert.match(rewritten, /\{Indian\}/);
  assert.equal(
    importPgn(source, { mode: 'variations', includeInitial: true }).positions
      .length,
    7
  );
});

test('PGN castling and en passant update all FEN fields', () => {
  const castled = final('1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.0-0 *');
  assert.equal(castled.error, '');
  assert.equal(
    castled.positions[0]!.fen,
    'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 3 5'
  );
  const captured = final('1.e4 a6 2.e5 d5 3.exd6 *');
  assert.equal(captured.error, '');
  assert.equal(
    captured.positions[0]!.fen,
    'rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3'
  );
});

test('custom FEN supports underpromotion and a black first move', () => {
  const promoted = final(
    '[SetUp "1"]\n[FEN "7k/P7/8/8/8/8/8/7K w - - 0 20"]\n20.a8=N *'
  );
  assert.equal(promoted.error, '');
  assert.equal(promoted.positions[0]!.fen, 'N6k/8/8/8/8/8/8/7K b - - 0 20');
  const black = final('[FEN "7k/8/8/8/8/8/8/7K b - - 0 25"]\n25...Kg8 *');
  assert.equal(black.error, '');
  assert.match(black.positions[0]!.fen, /w - - 1 26$/);
});

test('multiple games retain separate roots and escaped metadata', () => {
  const text = '[White "A \\"quoted\\""]\n1.e4 1-0\n\n[White "B"]\n1.d4 0-1';
  const result = final(text);
  assert.equal(result.error, '');
  assert.equal(result.positions.length, 2);
  assert.equal(result.positions[0]!.white, 'A "quoted"');
  assert.equal(result.positions[1]!.white, 'B');
  assert.equal(
    parsePgnGames('; comment\n% line\n1.e4 *')[0]!.root.children[0]!.san,
    'e4'
  );
});

test('invalid PGN is atomic and never imports a legal prefix as a full game', () => {
  for (const text of [
    '',
    'garbage',
    '1.e4 e5 2.Bh6 *',
    '1.e4+ *',
    '1.e4 (1.d4 *',
    '1.e4 ) *',
    '1.e4 () *',
    '1.e4 {unclosed',
    '[White "A]',
    '[SetUp "1"] 1.e4 *',
    '[Variant "Atomic"] 1.e4 *',
    '[Result "1-0"] 1.e4 0-1',
    '1.e4 1-0 1.d4 bad'
  ]) {
    const result = final(text);
    assert.equal(result.positions.length, 0, text);
    assert.notEqual(result.error, '', text);
  }
});

test('slot limits reject the entire import, while final-only selection fits', () => {
  assert.equal(importPgn('1.e4 e5 *', options, 1).positions.length, 0);
  assert.match(
    importPgn('1.e4 e5 *', options, 1).error,
    /^This import exceeds the free diagram slots \(1\)/
  );
  assert.equal(final('1.e4 e5 *').positions.length, 1);
  assert.equal(
    importPgn('1.e4 *', { ...options, includeInitial: true }, 2).positions
      .length,
    2
  );
});

test('PGN continuation starts from the selected position and remains legally replayable', () => {
  const game = parsePgnGames('1.e4 e5 (1...c5) 2.Nf3 *')[0]!;
  const selected = game.root.children[0]!;
  const continuation = pgnContinuation(selected);
  const replayed = parsePgnGames(
    '[FEN "' + positionFen(selected.position) + '"]\n' + continuation + ' *'
  )[0]!;
  assert.equal(replayed.root.children.length, 2);
  assert.equal(pgnContinuation(replayed.root), continuation);
});

test('SAN disambiguation, pinned en passant and castling through check obey our rules engine', () => {
  const prefix = '[FEN "7k/8/8/8/8/8/3N3N/K7 w - - 0 1"]\n';
  assert.match(final(prefix + '1.Nf3 *').error, /ambiguous/);
  assert.equal(final(prefix + '1.Ndf3 *').error, '');
  assert.equal(final(prefix + '1.Nhf3 *').error, '');
  assert.match(
    final('[FEN "k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1"]\n1.exd6 *').error,
    /Illegal/
  );
  assert.match(
    final('[FEN "4kr2/8/8/8/8/8/8/4K2R w K - 0 1"]\n1.O-O *').error,
    /Illegal/
  );
});

test('PGN input and nesting are bounded and long comments cannot disappear silently', () => {
  assert.match(final(' '.repeat(2_000_001)).error, /2 million/);
  assert.match(
    final('1.e4 ' + '(1.d4 '.repeat(33) + ')'.repeat(33) + '*').error,
    /nested/
  );
  assert.match(
    final('1.e4 {' + 'x'.repeat(501) + '} *').error,
    /comment exceeds/
  );
  assert.match(
    final('[White "' + 'x'.repeat(501) + '"] 1.e4 *').error,
    /White exceeds/
  );
  assert.match(final('[Result "bad"] 1.e4 *').error, /Result/);
  assert.match(final('1.e4 $256 *').error, /annotation numbers/);
});

test('each malformed game names its exact problem', () => {
  const cases: Array<[string, string]> = [
    ['[Result "2-0"] 1.e4 *', 'Invalid PGN Result header.'],
    ['[White "A"] [White "B"] 1.e4 *', 'Duplicate PGN header: White'],
    ['1.e4 {a {b} *', 'Malformed PGN comment.'],
    ['1.e4 $256 *', 'PGN annotation numbers must be between 0 and 255.'],
    ['$1 1.e4 *', 'An annotation requires a move.'],
    ['!! 1.e4 *', 'An annotation requires a move.'],
    ['(1.e4) *', 'Invalid or excessively nested PGN variation.'],
    ['1.e4 e5 (1...c5 1-0)', 'A game result cannot end inside a variation.'],
    ['1.e4 $x *', 'Unexpected PGN character at 6.'],
    ['1.e4 e5 2.Ke2# *', 'Incorrect check indication: Ke2#'],
    ['; only a comment', 'No PGN games found.'],
    ['[SetUp "1"] 1.e4 *', 'SetUp requires a FEN header.'],
    [
      '[Variant "Atomic"] 1.e4 *',
      'Only standard chess PGN games are supported.'
    ]
  ];
  for (const [text, message] of cases)
    assert.throws(() => parsePgnGames(text), { message }, text);
  assert.throws(() => parsePgnGames('x'.repeat(2_000_001)), {
    message: 'PGN input exceeds 2 million characters.'
  });
});

test('a byte order mark, queenside castling and move numbers with dots are accepted', () => {
  const game = parsePgnGames(
    '\uFEFF1.d4 d5 2.Nc3 Nc6 3.Bf4 Bf5 4.Qd2 Qd7 5.O-O-O 5...O-O-O *'
  )[0]!;
  let node = game.root;
  while (node.children[0]) node = node.children[0];
  assert.equal(node.san, 'O-O-O');
  assert.equal(node.parent!.san, 'O-O-O');
  assert.equal(game.result, '*');
});
