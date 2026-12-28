import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { CollectionBar } from '@/views/fairy/CollectionBar';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

function mount(index: number) {
  const selected: number[] = [];
  let closed = 0;
  render(
    h(CollectionBar, {
      collection: {
        name: 'Tourney',
        index,
        problems: ['1. #2', '2. h#3', '3. s#4'].map((label) => ({
          source: label,
          label,
          error: null,
          marks: '',
          olive: null
        }))
      },
      onSelect: (next: number) => selected.push(next),
      onClose: () => {
        closed++;
      }
    })
  );
  return { selected, closed: () => closed };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('problem collection bar', () => {
  afterEach(cleanup);

  test('names the collection and counts from one', () => {
    mount(1);
    const bar = screen.getByRole('group', {
      name: 'Problem collection Tourney'
    });
    assert.match(bar.textContent.replaceAll(/\s+/g, ' '), /2 \/ 3/);
    assert.equal(
      screen
        .getByRole('option', { name: '2. h#3' })
        .getAttribute('aria-selected'),
      'true'
    );
  });

  test('steps to the neighbours and jumps to a chosen problem', () => {
    const { selected } = mount(1);
    user.click(button('Previous problem'));
    user.click(button('Next problem'));
    user.click(screen.getByRole('option', { name: '3. s#4' }));
    assert.deepEqual(selected, [0, 2, 2]);
  });

  test('stops at both ends', () => {
    mount(0);
    assert.deepEqual(
      [button('Previous problem').disabled, button('Next problem').disabled],
      [true, false]
    );
    cleanup();
    mount(2);
    assert.deepEqual(
      [button('Previous problem').disabled, button('Next problem').disabled],
      [false, true]
    );
  });

  test('closes the collection', () => {
    const { closed, selected } = mount(0);
    user.click(button('Close the collection'));
    assert.equal(closed(), 1);
    assert.deepEqual(selected, []);
  });
});
