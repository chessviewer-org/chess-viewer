import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';

import { readOlive } from '@/lib/olive/readOlive';
import { writeOlive } from '@/lib/olive/writeOlive';

const popeye = (...commands: string[]) =>
  ['BeginProblem', ...commands, 'EndProblem'].join('\n');
const PIECES = 'Pieces White Ka1 Black Ke8';
const ENTRY = `---
authors:
  - Loyd, Samuel
source:
  name: 'Tidskrift, for Schack'
  date:
    year: 1920
algebraic:
  white: [Ka1, Qb2]
  black: [Ke8]
stipulation: '#2'
keywords:
  - Zugzwang
solution: |
  1.Qb2-b7 !
`;
const lines = (text: string) => text.split('\n');

describe('Olive writer', () => {
  test('writes every part of a problem', () => {
    const text = writeOlive(
      popeye(
        'Author Loyd, Samuel',
        'Origin Chess Monthly, vol. 3, issue 5, no. 12a, 1/5/1858',
        'Award 1st Prize (Paris Ty)',
        'Title Gambit',
        'Remark after a game',
        'Stipulation h#2',
        'Option SetPlay MaxSolutions 5',
        'Condition Circe PromOnly Q R',
        'Pieces White Ka1 Black Ke8 Neutral Pd4',
        'Pieces White Royal Sb2',
        'Twin b) Move e8 e7',
        'Twin Continued Move a1 a2'
      )
    );
    assert.deepEqual(lines(text), [
      '---',
      'authors:',
      '  - Loyd, Samuel',
      'source:',
      '  name: Chess Monthly',
      "  volume: '3'",
      "  issue: '5'",
      "  problemid: '12a'",
      '  date:',
      '    year: 1858',
      '    month: 5',
      '    day: 1',
      'award:',
      '  tourney:',
      '    name: Paris Ty',
      "  distinction: '1st Prize'",
      'algebraic:',
      '  black:',
      '    - Ke8',
      '  neutral:',
      '    - Pd4',
      '  white:',
      '    - Royal Sb2',
      '    - Ka1',
      "stipulation: 'h#2'",
      'options:',
      '  - SetPlay',
      '  - MaxSolutions 5',
      '  - Circe',
      '  - PromOnly Q R',
      'twins:',
      '  b: Move e8 e7',
      '  c: Continued Move a1 a2',
      'comments:',
      "  - 'Title: Gambit'",
      '  - after a game',
      ''
    ]);
  });

  test('starts the twins at a after a zero position', () => {
    const text = writeOlive(
      popeye(PIECES, 'ZeroPosition Move a1 b1', 'Twin Move a1 a2')
    );
    assert.match(text, /\ntwins:\n {2}a: Move a1 b1\n {2}b: Move a1 a2\n/);
  });

  test('numbers twins after z as z1 and z2', () => {
    const twins = Array.from({ length: 27 }, () => 'Twin Move a1 a2');
    const text = writeOlive(popeye(PIECES, ...twins));
    assert.deepEqual(
      [...text.matchAll(/^ {2}'?(\w+)'?: Move/gm)].map(([, id]) => id),
      [...'bcdefghijklmnopqrstuvwxyz', 'z1', 'z2']
    );
    const [read] = readOlive(text);
    assert.equal(read!.source.match(/^twin /gm)!.length, 27);
  });

  test('writes FEN pieces and only the castling limits that matter', () => {
    const text = writeOlive('4k2r/8/8/8/8/8/8/N3K3 w - - 0 1');
    assert.deepEqual(lines(text), [
      '---',
      'algebraic:',
      '  black:',
      '    - Ke8',
      '    - Rh8',
      '  white:',
      '    - Sa1',
      '    - Ke1',
      'options:',
      '  - NoCastling h8',
      ''
    ]);
  });

  test('leaves out the tourney when it is unknown, as Olive does', () => {
    const text = writeOlive(popeye('award 1st Prize', 'Pieces White Ka1'));
    assert.match(text, /^award:\n {2}distinction: '1st Prize'\nalgebraic:$/m);
  });

  test('writes turned symbols as a comment that is read back', () => {
    const text = writeOlive('4k3/8/8/8/8/8/8/*1Q3K3 w - - 0 1');
    assert.match(text, /\n {4}- Qa1\n/);
    assert.match(text, /\n {2}- 'ChessViewerSymbols a1=wQ90'\n/);
    assert.equal(parseFEN(readOlive(text)[0]!.source)[7]![0], 'wQ90');
  });

  test('marks a structured stipulation only when it cannot be told apart', () => {
    const comments = (stipulation: string) =>
      writeOlive(popeye(`SStipulation ${stipulation}`, PIECES)).includes(
        'ChessViewerStipulation structured'
      );
    assert.equal(comments('white s#1[1]'), false);
    assert.equal(comments('2->#1'), true);
  });
});

describe('an imported Olive entry', () => {
  const [problem] = readOlive(ENTRY);
  const { source, entry, olive } = problem!;
  const save = (text: string) => writeOlive(text, '', olive);

  test('is saved with all its fields while nothing changed', () => {
    assert.deepEqual(readOlive(save(source))[0]!.entry, entry);
    assert.match(save(source), /\n {2}name: Tidskrift, for Schack\n/);
  });

  test('keeps the solution when only the credits changed', () => {
    const saved = readOlive(
      save(source.replace('author Loyd, Samuel', 'author Loyd, Sam'))
    )[0]!.entry!;
    assert.deepEqual(saved, new Map([...entry!, ['authors', ['Loyd, Sam']]]));
  });

  test('adds marks beside the original comments and keeps them exact', () => {
    const text = `${ENTRY}comments:\n  - "two  spaces"\n  - ChessViewerMarks e4=red\n`;
    const [marked] = readOlive(text);
    const comments = (marks: string) =>
      readOlive(writeOlive(marked!.source, marks, text))[0]!.entry!.get(
        'comments'
      );
    assert.deepEqual(comments('e4=red'), [
      'two  spaces',
      'ChessViewerMarks e4=red'
    ]);
    assert.deepEqual(comments('e5=red'), [
      'two spaces',
      'ChessViewerMarks e5=red'
    ]);
    assert.deepEqual(comments(''), ['two spaces']);
  });

  test('ignores a stored entry that is damaged', () => {
    const plain = writeOlive(source);
    for (const stored of ['algebraic: [', 'algebraic: {white: [Ka9]}', ''])
      assert.equal(writeOlive(source, '', stored), plain, stored);
  });

  test('drops an author that was removed', () => {
    const saved = readOlive(save(source.replace('author Loyd, Samuel\n', '')));
    assert.equal(saved[0]!.entry!.has('authors'), false);
    assert.equal(saved[0]!.entry!.has('solution'), true);
  });

  test('drops the solution when the problem itself changed', () => {
    for (const [from, to] of [
      ['Qb2', 'Qb3'],
      ['stipulation #2', 'stipulation #3'],
      ['EndProblem', 'option SetPlay\nEndProblem'],
      ['EndProblem', 'twin Move a1 a2\nEndProblem']
    ] as const) {
      const text = save(source.replace(from, to));
      assert.doesNotMatch(text, /solution|keywords/, to);
      assert.match(text, /Loyd, Samuel/);
    }
  });

  test('replaces the older source and award fields together', () => {
    const [old] = readOlive(
      "algebraic: {white: [Ka1]}\nsource: A\nsource-id: '7'\ndate: '1938'\ndistinction: Prize\nsolution: x"
    );
    const edited = old!.source
      .replace('origin A, no. 7, 1938', 'origin B, 1939')
      .replace('award Prize', 'award 2nd Prize');
    const saved = readOlive(writeOlive(edited, '', old!.olive))[0]!.entry!;
    assert.deepEqual([...saved.keys()].sort(), [
      'algebraic',
      'award',
      'solution',
      'source'
    ]);
    assert.deepEqual(
      saved.get('source'),
      new Map<string, unknown>([
        ['name', 'B'],
        ['date', new Map([['year', 1939]])]
      ])
    );
  });
});
