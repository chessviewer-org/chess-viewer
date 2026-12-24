import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { type ComponentProps, createElement as h } from 'react';

import { PositionCard } from '@/views/advancedFen/components/PositionCard';
import styles from '@/views/advancedFen/styles/positions-tab.module.scss';

import { settle } from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

type Props = ComponentProps<typeof PositionCard>;

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const problem = (...lines: string[]) =>
  [
    'BeginProblem',
    'Stipulation #2',
    ...lines,
    'Pieces White Ke1 Black Ke8',
    'EndProblem'
  ].join('\n');

function show(props: Partial<Props> = {}) {
  const calls: unknown[][] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  render(
    h(PositionCard, {
      fen: KINGS,
      index: 1,
      wide: false,
      error: undefined,
      duplicate: false,
      favorite: false,
      pasted: false,
      removable: true,
      onUpdateFen: record('update'),
      onRemoveFen: record('remove'),
      onToggleFavorite: record('favorite'),
      onPasteFEN: record('paste'),
      ...props
    })
  );
  return calls;
}

const box = () => screen.getByRole('textbox', { name: 'Position 2' });
const button = (name: string) => screen.queryByRole('button', { name });
const buttons = () =>
  screen.getAllByRole('button').map((item) => item.getAttribute('aria-label'));
const count = (className: string) =>
  document.querySelectorAll(`.${className}`).length;
const summary = () =>
  [
    ...document.querySelectorAll('[aria-label="Popeye problem summary"] li')
  ].map(({ textContent }) => textContent);

describe('one position of the batch', () => {
  afterEach(cleanup);

  test('a valid one has a format, a favourite and every action', () => {
    const calls = show();
    assert.match(document.body.textContent, /^2Position 2FEN/);
    assert.equal(
      screen.queryByRole('img', { name: 'Valid position' }) === null,
      false
    );
    assert.equal(count(styles.validityError), 0);
    assert.equal(box().hasAttribute('aria-invalid'), false);
    assert.equal(box().hasAttribute('data-state'), false);
    assert.deepEqual(buttons(), [
      'Toggle favorite',
      'Copy position 2',
      'Paste into position 2',
      'Remove position 2'
    ]);
    for (const name of buttons()) user.click(button(name!)!);
    assert.deepEqual(calls, [
      ['favorite', KINGS],
      ['paste', 1],
      ['remove', 1]
    ]);
    assert.equal(clipboard.text, KINGS);
  });

  test('an empty or the only one offers less', () => {
    show({ fen: '', removable: false });
    assert.deepEqual(buttons(), ['Paste into position 2']);
    assert.equal(screen.queryByRole('img', { name: /position$/ }), null);
  });

  test('a broken one says what is wrong and cannot be a favourite', () => {
    show({ error: 'Too many ranks' });
    assert.equal(button('Toggle favorite'), null);
    assert.equal(count(styles.validityError), 1);
    assert.equal(
      screen.queryByRole('img', { name: 'Invalid position' }) === null,
      false
    );
    assert.equal(box().getAttribute('data-state'), 'error');
    assert.equal(box().getAttribute('aria-invalid'), 'true');
    assert.equal(
      document.querySelector(`[id="${box().getAttribute('aria-describedby')}"]`)
        ?.textContent,
      'Too many ranks'
    );
  });

  test('a repeated one is explained instead of its other error', () => {
    show({ duplicate: true, error: 'Too many ranks' });
    assert.equal(box().getAttribute('data-state'), 'duplicate');
    assert.equal(document.body.textContent.includes('Too many ranks'), false);
    assert.match(
      document.querySelector(
        `[id="${box().getAttribute('aria-describedby')}"]`
      )!.textContent,
      /already in another slot/
    );
  });

  test('shows its state in the buttons and its width in the card', async () => {
    show();
    const star = () =>
      button('Toggle favorite')!.querySelector('svg')!.getAttribute('fill');
    assert.equal(star(), 'none');
    assert.equal(count(styles.doneIcon) + count(styles.wide), 0);
    user.click(button('Copy position 2')!);
    await settle();
    assert.equal(count(styles.doneIcon), 1);
    cleanup();
    show({ favorite: true, pasted: true, wide: true });
    assert.equal(star(), 'currentColor');
    assert.equal(
      button('Toggle favorite')!.getAttribute('aria-pressed'),
      'true'
    );
    assert.equal(count(styles.doneIcon), 1);
    assert.equal(count(styles.wide), 1);
  });

  test('a problem is summed up, with its twins when it has some', () => {
    show({ fen: problem('Condition Circe') });
    assert.deepEqual(summary().slice(0, 3), ['#2', 'Circe', '2 pieces']);
    const plain = summary().length;
    assert.equal(
      summary().some((item) => /twin/.test(item)),
      false
    );
    cleanup();
    show({ fen: problem('Condition Circe', 'Twin Move e1 a1') });
    assert.equal(summary().length, plain + 1);
    assert.match(summary()[3]!, /^\d twins?$/);
    cleanup();
    show({ fen: problem(), error: 'Broken' });
    assert.deepEqual(summary(), []);
  });
});
