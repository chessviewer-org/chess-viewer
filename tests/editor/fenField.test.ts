import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { createElement as h } from 'react';

import { FenError } from '@/modules/editor/fen/components/FenError';
import { FenInputField } from '@/modules/editor/fen/components/FenInputField';
import { FenToolbar } from '@/modules/editor/fen/components/FenToolbar';
import { FenBatchProvider } from '@/modules/editor/fen/FenBatchProvider';

import { settle } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const PROBLEM = 'BeginProblem\nPieces White Ke1 Black Ke8\nEndProblem';

let calls: string[][] = [];

const store = { cards: [], setCards: () => {} };
const inBatch = (child: ReturnType<typeof h>) =>
  render(h(FenBatchProvider, null, child));
const field = () => screen.getByRole('textbox', { name: 'FEN notation input' });

function open(fen: string, extra: { allowBatch?: boolean } = {}) {
  inBatch(
    h(FenInputField, {
      ...store,
      fen,
      onChange: (next: string) => calls.push(['change', next]),
      onNotification: (message: string, type: string) =>
        calls.push([type, message]),
      ...extra
    })
  );
}

beforeEach(() => {
  calls = [];
});
afterEach(cleanup);

describe('the FEN field', () => {
  test('is one line of limited text without a complaint', () => {
    open(KINGS);
    assert.deepEqual(
      ['rows', 'maxlength', 'aria-invalid', 'aria-describedby'].map((name) =>
        field().getAttribute(name)
      ),
      ['1', String(MAX_POSITION_LENGTH), 'false', null]
    );
    assert.equal(field().className.trim(), 'textareaField');
    assert.equal(document.querySelectorAll('.inputWrapperNormal').length, 1);
    assert.equal(screen.getByRole('alert').textContent, '');
  });

  test('says what is wrong with the position', async () => {
    open(KINGS);
    user.type(field(), 'bad');
    await actAsync(() => settle(350));
    assert.deepEqual(
      ['aria-invalid', 'aria-describedby'].map((name) =>
        field().getAttribute(name)
      ),
      ['true', 'fen-error']
    );
    assert.equal(field().className, 'textareaField textareaFieldError');
    assert.equal(document.querySelectorAll('.inputWrapperError').length, 1);
    assert.equal(
      screen.getByRole('alert').textContent,
      'Invalid FEN: expected 8 ranks, got 1'
    );
  });

  test('takes total invisible pieces at once and keeps the typed text', async () => {
    open(KINGS);
    const typed = PROBLEM.replace('Ke8', 'Ke8 TotalInvisible 2');
    user.type(field(), typed);
    const taken =
      'BeginProblem\nPieces White Ke1 Black Ke8 \nRemark TotalInvisible 2\nEndProblem';
    assert.deepEqual(calls, [['change', taken]]);
    assert.equal((field() as unknown as { value: string }).value, typed);
    await actAsync(() => settle(350));
    assert.equal(screen.getByRole('alert').textContent, '');
    assert.deepEqual(calls, [['change', taken]]);
  });

  test('is left with Enter; a problem needs Control or Command', () => {
    const leaves = (fen: string, key: string, init = {}) => {
      open(fen);
      field().focus();
      const kept = user.keyDown(field(), key, init);
      const focused = (document.activeElement as unknown) === field();
      cleanup();
      assert.equal(kept, focused);
      return !focused;
    };
    assert.equal(leaves(KINGS, 'Enter'), true);
    assert.equal(leaves(KINGS, 'a', { ctrlKey: true }), false);
    assert.equal(leaves(PROBLEM, 'Enter'), false);
    assert.equal(leaves(PROBLEM, 'Enter', { ctrlKey: true }), true);
    assert.equal(leaves(PROBLEM, 'Enter', { metaKey: true }), true);
  });

  test('offers the batch list only where it can be used', () => {
    const names = () =>
      screen
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label') ?? '')
        .filter((name) => /batch|advanced|list/i.test(name));
    open(KINGS);
    assert.equal(names().length, 1);
    cleanup();
    open(KINGS, { allowBatch: false });
    assert.equal(names().length, 0);
  });

  test('a text over the limit never becomes the position', () => {
    inBatch(
      h(FenToolbar, {
        ...store,
        fen: KINGS,
        setFen: (next: string) => calls.push(['set', next]),
        replaceFen: () => {},
        saveManualFen: () => {}
      })
    );
    user.type(
      field(),
      `BeginProblem\nTitle ${'y'.repeat(MAX_POSITION_LENGTH)}\nPieces White Ke1 Black Ke8\nEndProblem`
    );
    field().blur();
    assert.deepEqual(calls, []);
  });
});

describe('the FEN error', () => {
  test('takes room only while there is a message', () => {
    const shown = (message: string) => {
      const { container } = render(h(FenError, { message }));
      const { className } = container.firstChild as unknown as Element;
      cleanup();
      return className;
    };
    assert.deepEqual(
      [shown(''), shown('Wrong')],
      [
        'errorContainer errorContainerHidden',
        'errorContainer errorContainerVisible'
      ]
    );
  });
});
