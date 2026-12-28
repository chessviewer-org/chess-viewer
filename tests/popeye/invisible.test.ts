import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parsePopeye } from 'problemist/popeye';

import {
  hideInvisible,
  joinInvisible,
  showInvisible,
  splitInvisible
} from '@/lib/popeye/invisible';
import { takeMarks } from '@/lib/popeye/markRemark';

const doc = (...lines: string[]) =>
  ['BeginProblem', ...lines, 'EndProblem'].join('\n');
const commands = (source: string) => parsePopeye(source).commands;

describe('total invisible pieces', () => {
  test('become a remark wherever Popeye accepts them', () => {
    for (const source of [
      doc('Pieces White Ka1 Black Ke8 TotalInvisible 2'),
      doc('Pieces TotalInvisible 2 White Ka1 Black Ke8'),
      doc('Pieces White Ka1 Black Ke8', '  TotalInv 2'),
      'BeginProblem Pieces White Ka1 Black Ke8 totalinvisible 2 EndProblem'
    ]) {
      const { board, commands: found } = parsePopeye(hideInvisible(source));
      assert.deepEqual(
        found,
        [{ keyword: 'remark', value: 'TotalInvisible 2' }],
        source
      );
      assert.equal(board.flat().filter(Boolean).length, 2);
    }
  });

  test('keep the language of the problem', () => {
    const german = hideInvisible(
      'AnfangProblem\nForderung #2\nSteine Weiss Ka1 Dd1 Schwarz Ke8 TotalUnsichtbar 1\nEndeProblem'
    );
    assert.equal(parsePopeye(german).language, 'de');
    assert.match(german, /TotalInvisible 1/);
    const shown = showInvisible(german);
    assert.match(shown, /^AnfangProblem/);
    assert.match(shown, /^Steine TotalUnsichtbar 1$/m);
  });

  test('leave text, other words and broken numbers alone', () => {
    for (const source of [
      doc('Author TotalInvisible 2', 'Pieces White Ka1'),
      doc('Pieces White Ka1', 'Twin Move a1 a2'),
      doc('Pieces White Ka1 TotalInvisible'),
      doc('Pieces White Ka1 TotalInvisible Sb1'),
      '8/8/8/8/8/8/8/8 w - - 0 1',
      'TotalInvisible 2'
    ])
      assert.equal(hideInvisible(source), source);
  });

  test('return to Popeye after the pieces and before the twins', () => {
    assert.equal(
      showInvisible(
        doc(
          'stipulation #2',
          'remark TotalInvisible 2',
          'Pieces White Ka1',
          'twin Move a1 a2',
          'twin Move a1 a3'
        )
      ),
      doc(
        'stipulation #2',
        'Pieces White Ka1',
        'Pieces TotalInvisible 2',
        'twin Move a1 a2',
        'twin Move a1 a3'
      )
    );
    const plain = doc('author TotalInvisible 2', 'Pieces White Ka1');
    assert.equal(showInvisible(plain), plain);
  });

  test('are edited apart from the other remarks', () => {
    assert.deepEqual(splitInvisible('one\nTotalInvisible 2\n\ntwo'), {
      count: '2',
      text: 'one\n\ntwo'
    });
    assert.deepEqual(splitInvisible('TotalInvisible x'), {
      count: '',
      text: 'TotalInvisible x'
    });
    assert.equal(joinInvisible('3', 'one'), 'TotalInvisible 3\none');
    assert.equal(joinInvisible('3', ''), 'TotalInvisible 3');
    assert.equal(joinInvisible('', 'one'), 'one');
  });
});

describe('marks of a Popeye file', () => {
  test('are taken out of the problem', () => {
    const { source, marks } = takeMarks(
      doc('remark a', 'Remark ChessViewerMarks e4=red', 'Pieces White Ka1')
    );
    assert.equal(marks, 'e4=red');
    assert.deepEqual(commands(source), [{ keyword: 'remark', value: 'a' }]);
    const plain = doc('remark about ChessViewerMarks', 'Pieces White Ka1');
    assert.deepEqual(takeMarks(plain), { source: plain, marks: '' });
  });

  test('1 MB of any filler does not freeze the reading', () => {
    const size = 1024 * 1024;
    const started = performance.now();
    for (const filler of ['\n', ' ', '\t', ' \n', 't ', 't', 't 1 ', 'x']) {
      const text = `x${filler.repeat(size / filler.length)}x`;
      assert.equal(hideInvisible(text), text);
      assert.deepEqual(takeMarks(text), { source: text, marks: '' });
    }
    assert.ok(performance.now() - started < 5000);
  });
});
