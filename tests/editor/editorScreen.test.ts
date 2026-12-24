import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import styles from '@/modules/board/styles/board.module.scss';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { installFakeEngines } from '@tests/support/fakeEngines';

installFakeEngines();
beforeEach(resetBrowser);
afterEach(cleanup);

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';

const fen = () =>
  screen.getByRole('textbox', { name: 'FEN notation input' }).value;
const grid = () => screen.getByRole('grid');
const root = () => document.querySelector('[data-palette-mode]')!;
const square = (row: number, col: number) =>
  document.querySelector(`#sq-${row}-${col}`)!;
const selected = () =>
  [...grid().querySelectorAll('[aria-selected="true"]')].map(({ id }) => id);
const button = (name: string) => screen.getAllByRole('button', { name })[0]!;
const pressed = (name: string) => button(name).getAttribute('aria-pressed');

async function editorWith(position: string) {
  await visit('/');
  user.type(
    screen.getByRole('textbox', { name: 'FEN notation input' }),
    position
  );
  await settle(100);
}

async function openAnalysis() {
  user.click(button('Computer analysis'));
  await waitFor(
    () => screen.queryByRole('button', { name: 'Engine settings' }),
    'the analysis panel'
  );
}

async function enforceRules() {
  user.click(screen.getByRole('button', { name: 'Engine settings' }));
  await settle();
  user.click(screen.getByRole('checkbox', { name: 'Enforce chess rules' }));
  await settle();
}

describe('the selection on the editor board', () => {
  test('ends with a click outside, but not on the tools', async () => {
    await editorWith(KINGS);
    user.click(square(7, 0));
    await settle();
    assert.deepEqual(selected(), ['sq-7-0']);
    user.click(screen.getByRole('heading', { name: 'Board tools' }));
    await settle();
    assert.deepEqual(selected(), ['sq-7-0']);
    user.click(root());
    await settle();
    assert.deepEqual(selected(), []);
  });

  test('a new visitor may place pieces against the rules', async () => {
    await editorWith(KINGS);
    user.click(square(7, 0));
    await settle();
    user.click(square(3, 3));
    await settle(100);
    assert.equal(fen(), '8/8/8/3K4/8/8/8/7k w - - 0 1');
  });
});

describe('analysis on the editor board', () => {
  test('its arrows are kept for a reload only while the panel is open', async () => {
    await visit('/');
    assert.equal(root().getAttribute('data-analysis-open'), 'false');
    assert.equal(root().hasAttribute('data-snapshot-arrows'), false);
    assert.equal(document.querySelectorAll(`.${styles.shapes}`).length, 0);
    await openAnalysis();
    await waitFor(
      () => root().hasAttribute('data-snapshot-arrows'),
      'the engine arrows'
    );
    assert.equal(root().getAttribute('data-analysis-open'), 'true');
    const saved = JSON.parse(root().getAttribute('data-snapshot-arrows')!);
    assert.equal(saved.fen, fen());
    assert.equal(saved.arrows.length > 0, true);
    assert.equal(
      document.querySelectorAll(`.${styles.shapes} line`).length,
      saved.arrows.length
    );
    user.click(button('Computer analysis'));
    await waitFor(
      () => root().getAttribute('data-analysis-open') === 'false',
      'the closed panel'
    );
    assert.equal(root().hasAttribute('data-snapshot-arrows'), false);
    assert.equal(document.querySelectorAll(`.${styles.shapes}`).length, 0);
  });

  test('puts an active drawing tool away', async () => {
    await editorWith(KINGS);
    user.click(button('Highlight'));
    await settle();
    assert.equal(grid().getAttribute('data-tool'), 'highlight');
    await openAnalysis();
    assert.equal(grid().hasAttribute('data-tool'), false);
  });

  test('turning the rules on ends the selection and blocks erasing', async () => {
    await editorWith(KINGS);
    await openAnalysis();
    user.click(square(7, 0));
    await settle();
    assert.deepEqual(selected(), ['sq-7-0']);
    await enforceRules();
    assert.deepEqual(selected(), []);
    user.click(button('Computer analysis'));
    await waitFor(
      () => root().getAttribute('data-analysis-open') === 'false',
      'the closed panel'
    );
    assert.equal(button('Erase').disabled, true);
    user.click(button('Highlight'));
    await settle();
    assert.equal(pressed('Highlight'), 'true');
  });
});

describe('marks and details of the editor position', () => {
  test('marks can be cleared only when there are some', async () => {
    await editorWith(KINGS);
    assert.equal(button('Clear marks').disabled, true);
    user.click(button('Highlight'));
    await settle();
    user.click(square(3, 3));
    await settle();
    assert.equal(button('Clear marks').disabled, false);
    user.click(button('Clear marks'));
    await settle();
    assert.equal(button('Clear marks').disabled, true);
  });

  test('changed details end the selection and can be undone', async () => {
    await editorWith(KINGS);
    user.click(square(7, 0));
    await settle();
    user.click(
      screen
        .getAllByRole('button')
        .find((item) => item.textContent === 'Position DetailsWhite to move')!
    );
    await waitFor(() => screen.queryByRole('dialog'), 'the details dialog');
    user.click(screen.getByRole('button', { name: 'Black' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Apply' }));
    await settle(100);
    assert.equal(fen(), '8/8/8/8/8/8/8/K6k b - - 0 1');
    assert.deepEqual(selected(), []);
    assert.equal(screen.queryByRole('dialog'), null);
    assert.equal(document.body.textContent.includes('Black to move'), true);
    user.click(button('Undo last change'));
    await settle(100);
    assert.equal(fen(), KINGS);
  });
});
