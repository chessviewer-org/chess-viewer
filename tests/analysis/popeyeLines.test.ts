import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  hasPopeyeOption,
  popeyeLines,
  searchLimit,
  SHOWN_TRIES,
  sortPopeyeLines,
  TRY_SEARCH_LIMIT
} from '@/modules/analysis/session/popeyeLines';

const source = (...lines: string[]) =>
  ['BeginProblem', ...lines, 'Pieces White Ka1 Black Kh8', 'EndProblem'].join(
    '\n'
  );

describe('reading the lines of Popeye', () => {
  test('options are read from the problem, not from its texts', () => {
    assert.equal(hasPopeyeOption(source('Option SetPlay Try'), 'Try'), true);
    assert.equal(hasPopeyeOption(source('option setplay'), 'SetPlay'), true);
    assert.equal(hasPopeyeOption(source('Option setp'), 'SetPlay'), true);
    assert.equal(hasPopeyeOption(source('Option SetPlay'), 'Try'), false);
    assert.equal(hasPopeyeOption(source('Title Try this'), 'Try'), false);
    assert.equal(hasPopeyeOption('8/8/8/8/8/8/8/K6k w - - 0 1', 'Try'), false);
  });

  test('tries do not use up the solutions that were asked for', () => {
    assert.equal(searchLimit(source('Option Try'), 3), TRY_SEARCH_LIMIT);
    assert.equal(searchLimit(source('Option SetPlay'), 3), 3);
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
