import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { joinFilled } from '@/lib/utils/joinFilled';
import { classNames } from '@/ui/classNames';

describe('joining optional text', () => {
  test('class names skip what is off and keep the order', () => {
    assert.equal(classNames('a', false, undefined, '', 'b'), 'a b');
    assert.equal(classNames(), '');
  });

  test('empty parts leave no separator behind', () => {
    assert.equal(
      joinFilled(['Loyd', '', 'London 1867'], ', '),
      'Loyd, London 1867'
    );
    assert.equal(joinFilled(['', ''], ', '), '');
  });
});
