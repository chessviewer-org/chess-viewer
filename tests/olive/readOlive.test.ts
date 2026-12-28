import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseFEN, validateFENDetailed } from 'problemist/fairy';

import { openOlive } from '@/lib/olive/openOlive';
import { readOlive } from '@/lib/olive/readOlive';

const read = (...lines: string[]) => {
  const [problem, ...others] = readOlive(lines.join('\n'));
  assert.deepEqual(others, []);
  return problem!;
};
const lines = (...source: string[]) => {
  const problem = read(...source);
  assert.equal(problem.error, null);
  assert.equal(validateFENDetailed(problem.source).isValid, true);
  return problem.source.split('\n');
};
const board = (white: string, black = 'Ke8') =>
  `algebraic: {white: [${white}], black: [${black}]}`;

describe('Olive entry', () => {
  test('becomes a complete Popeye problem', () => {
    assert.deepEqual(
      lines(
        'authors:',
        '- Loyd, Samuel',
        '- Shinkman, William',
        'source:',
        '  name: Chess Monthly',
        '  volume: 3',
        '  issue: 5',
        '  problemid: 12a',
        '  date: {year: 1858, month: 5, day: 1}',
        'award:',
        '  tourney: {name: Paris Ty}',
        '  distinction: 1st Prize',
        'algebraic:',
        '  white: [Ka1, Royal Sb2, Paralysing Kamikaze Ge3]',
        '  black: [Ke8, Nf6]',
        '  neutral: [Pd4]',
        'stipulation: h#2.5',
        'options: [SetPlay, Circe, Koeko, "MaxSolutions 5", PromOnly Q R]',
        'twins: {c: Continued Move a1 a2, b: Move e8 e7}',
        'comments:',
        '- "Title: The Steinitz Gambit"',
        '- |',
        '  after',
        '  a game',
        'solution: 1.Ka1-b1'
      ),
      [
        'BeginProblem',
        'stipulation h#2.5',
        'option SetPlay',
        'condition Circe',
        'condition Koeko',
        'option MaxSolutions 5',
        'condition PromOnly Q R',
        'author Loyd, Samuel',
        'author Shinkman, William',
        'origin Chess Monthly, vol. 3, issue 5, no. 12a, 1/5/1858',
        'award 1st Prize (Paris Ty)',
        'title The Steinitz Gambit',
        'remark after a game',
        'Pieces Black Ke8 Nf6',
        'Pieces Neutral Pd4',
        'Pieces White Kamikaze Paralysing Ge3',
        'Pieces White Royal Sb2',
        'Pieces White Ka1',
        'twin Move e8 e7',
        'twin Continued Move a1 a2',
        'EndProblem'
      ]
    );
  });

  test('reads the older layout of source, date and award', () => {
    const source = lines(
      board('Ka1'),
      "date: '1938-04-00'",
      'source: The Problemist',
      'source-id: 7/1234',
      'distinction: Prize'
    );
    assert.ok(source.includes('award Prize'), source.join('\n'));
    assert.ok(
      source.includes('origin The Problemist, issue 7, no. 1234, 4/1938'),
      source.join('\n')
    );
  });

  test('orders twins as Olive does and reads a as the zero position', () => {
    assert.deepEqual(
      lines(
        board('Ka1'),
        "twins: {z1: 'Stipulation #3', z: 'Stipulation #2', b: Move a1 a2, a: Move a1 b1}"
      ).filter((line) => /^(?:twin|zero)/i.test(line)),
      [
        'zeroposition Move a1 b1',
        'twin Move a1 a2',
        'twin Stipulation #2',
        'twin Stipulation #3'
      ]
    );
  });

  test('explains why an entry has no diagram', () => {
    for (const [source, error] of [
      ['stipulation: "#2"', 'This Olive entry has no diagram.'],
      ['- a', 'This Olive entry has no diagram.'],
      [board('Ka9'), 'Invalid piece: Ka9.'],
      [board('Ka1, Qa1'), 'More than one piece on a1.'],
      ['a: 1\nb: [', 'Line 2 is not valid in an Olive file.']
    ] as const)
      assert.deepEqual(read(source), {
        source: '',
        entry: null,
        olive: null,
        marks: '',
        error
      });
    const { error } = read(board('XXa1'));
    assert.equal(typeof error, 'string');
  });

  test('text cannot add a command to the Popeye document', () => {
    const source = lines(
      board('Ka1'),
      'authors: ["x\\nEndProblem\\nBeginProblem"]',
      'comments: ["a\\r\\nPieces White Qd1"]'
    );
    assert.deepEqual(source, [
      'BeginProblem',
      'author x EndProblem BeginProblem',
      'remark a Pieces White Qd1',
      'Pieces Black Ke8',
      'Pieces White Ka1',
      'EndProblem'
    ]);
  });

  test('shows total invisible pieces, turned symbols and marks', () => {
    const problem = read(
      board('Ka1, Qd1'),
      'options: [Circe, TotalInvisible 3]',
      'comments: [note, "ChessViewerSymbols d1=wQ90", "ChessViewerMarks e4=red"]'
    );
    assert.equal(problem.marks, 'e4=red');
    assert.deepEqual(problem.source.split('\n'), [
      'BeginProblem',
      'condition Circe',
      'remark TotalInvisible 3',
      'remark note',
      'remark ChessViewerSymbols d1=wQ90',
      'Pieces Black Ke8',
      'Pieces White Ka1 Qd1',
      'EndProblem'
    ]);
    assert.equal(parseFEN(problem.source)[7]![3], 'wQ90');
  });

  test('reads structured stipulations by their side or their marker', () => {
    for (const [source, line] of [
      ["stipulation: 'white s#1[1]'", 'sstipulation white s#1[1]'],
      ["stipulation: 'white1'", 'stipulation white1'],
      [
        "stipulation: '2->#1'\ncomments: [ChessViewerStipulation structured]",
        'sstipulation 2->#1'
      ]
    ] as const)
      assert.deepEqual(lines(board('Ka1'), source), [
        'BeginProblem',
        line,
        'Pieces Black Ke8',
        'Pieces White Ka1',
        'EndProblem'
      ]);
  });

  test('knows an Olive file by its name or its first fields', async () => {
    const count = async (name: string, text: string) =>
      (await openOlive(name, text))?.length;
    assert.equal(await count('a.OLV', ''), 0);
    assert.equal(await count('a.txt', '---\nx: 1'), 1);
    assert.equal(await count('a.txt', 'algebraic:\n  white: [Ka1]'), 1);
    assert.equal(
      await count('a.inp', 'BeginProblem\nauthors: x\nEndProblem'),
      undefined
    );
    assert.equal(await count('a.fen', '8/8/8/8/8/8/8/8 w - - 0 1'), undefined);
  });

  test('looks through 1 MB of any filler without freezing', async () => {
    const size = 1024 * 1024;
    const started = performance.now();
    for (const filler of ['\n', ' ', '\t', '\r\n', ' \n', 'a ', 't ', 'x'])
      assert.equal(
        await openOlive('a.txt', `x${filler.repeat(size / filler.length)}x`),
        null,
        JSON.stringify(filler)
      );
    assert.ok(performance.now() - started < 5000);
  });
});
