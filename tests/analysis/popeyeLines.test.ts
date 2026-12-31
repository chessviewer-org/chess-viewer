import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  hasSetPlay,
  popeyeLines,
  SHOWN_TRIES,
  sortPopeyeLines
} from '@/modules/analysis/session/popeyeLines';

const source = (...lines: string[]) =>
  ['BeginProblem', ...lines, 'Pieces White Ka1 Black Kh8', 'EndProblem'].join(
    '\n'
  );

describe('reading the lines of Popeye', () => {
  test('options are read from the problem, not from its texts', () => {
    assert.equal(hasSetPlay(source('Option SetPlay Try')), true);
    assert.equal(hasSetPlay(source('option setplay')), true);
    assert.equal(hasSetPlay(source('Option setp')), true);
    assert.equal(hasSetPlay(source('Option Try')), false);
    assert.equal(hasSetPlay(source('Title SetPlay')), false);
    assert.equal(hasSetPlay('8/8/8/8/8/8/8/K6k w - - 0 1'), false);
  });

  test('set play stands beside the only key', () => {
    const output = '      1...Ka8-b8\n   1.Qh3-d7 !\n      1...a7-a5';
    assert.deepEqual(
      popeyeLines(output, []).map(({ key, variations }) => [
        key,
        variations.map(({ text }) => text.trim())
      ]),
      [
        ['1...Ka8-b8', []],
        ['1.Qh3-d7 !', ['1...a7-a5']]
      ]
    );
  });

  test('fifty tries are shown', () => {
    assert.equal(SHOWN_TRIES, 50);
  });

  test('defences after a key stay below it, set play stands alone', () => {
    const output = [
      'a) ',
      '      1...Ka8-b8',
      '          2.Qh3-h8 #',
      '   1.Qh3-d7 ! threat:',
      '      1...a7-a5',
      '          2.Qd7-b7 #',
      'b) wQh3-->g3',
      '      1...Kb8-a8',
      '   1.Qg3-g7 ? threat:',
      '    but',
      '      1...a7-a6 !'
    ].join('\r\n');
    assert.deepEqual(
      popeyeLines(output, []).map(({ twin, key, variations }) => [
        twin,
        key,
        variations.length
      ]),
      [
        ['a)', '1...Ka8-b8', 1],
        ['a)', '1.Qh3-d7 ! threat:', 2],
        ['b) wQh3-->g3', '1...Kb8-a8', 0],
        ['b) wQh3-->g3', '1.Qg3-g7 ? threat:', 1]
      ]
    );
    assert.deepEqual(popeyeLines('solution finished.', []), []);
  });

  test('every solution is listed first and only the first tries are shown', () => {
    const output = [
      '      1...Ka8-b8',
      ...Array.from(
        { length: SHOWN_TRIES + 5 },
        (_, i) => `   1.a${i} ? threat:`
      ),
      '   1.Qa1-a2 + !',
      '   1.Qa1-a3 + ? threat:'
    ].join('\n');
    const { shown, counts } = sortPopeyeLines(
      popeyeLines(output, []),
      source('Option SetPlay Try'),
      '#2'
    );
    assert.deepEqual(counts, {
      solutions: 1,
      tries: SHOWN_TRIES + 6,
      setPlay: 1
    });
    assert.equal(shown.length, SHOWN_TRIES + 2);
    assert.deepEqual(
      shown.slice(0, 3).map(({ key }) => key),
      ['1.Qa1-a2 + !', '1...Ka8-b8', '1.a0 ? threat:']
    );
  });
});
