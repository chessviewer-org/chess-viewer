import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { EMPTY_FEN, STARTING_FEN } from 'problemist';
import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { createElement as h } from 'react';

import { FenToolbar } from '@/modules/editor/fen/components/FenToolbar';
import { FenBatchProvider } from '@/modules/editor/fen/FenBatchProvider';

import { settle } from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  render,
  screen,
  user,
  visitPath
} from '@tests/support/domEnvironment';

const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';

let calls: string[][] = [];

function mount(fen = FEN) {
  render(
    h(
      FenBatchProvider,
      null,
      h(FenToolbar, {
        fen,
        cards: [],
        setCards: () => {},
        setFen: (next: string) => calls.push(['set', next]),
        replaceFen: (next: string) => calls.push(['replace', next]),
        saveManualFen: (next: string) => calls.push(['save', next]),
        onNotification: (message: string, type: string) =>
          calls.push([type, message])
      })
    )
  );
}

const field = () => screen.getAllByRole('textbox')[0]!;

async function paste(text: string) {
  clipboard.text = text;
  user.click(screen.getByRole('button', { name: /paste/i }));
  await settle();
}

describe('FEN toolbar', () => {
  beforeEach(() => {
    calls = [];
    visitPath('/');
  });
  afterEach(cleanup);

  test('clearing and resetting replace the position as a whole', () => {
    mount();
    user.click(screen.getByRole('button', { name: 'Clear board' }));
    user.click(
      screen.getByRole('button', { name: 'Reset to starting position' })
    );
    assert.deepEqual(calls, [
      ['replace', EMPTY_FEN],
      ['replace', STARTING_FEN]
    ]);
  });

  test('typing edits the position and leaving the field saves it trimmed', () => {
    mount(` ${FEN} `);
    const next = '8/8/8/8/8/8/8/k6K b - - 0 1';
    user.type(field(), next);
    assert.deepEqual(calls, [['set', next]]);
    field().blur();
    assert.deepEqual(calls, [
      ['set', next],
      ['set', next],
      ['save', FEN]
    ]);
  });

  test('a wrong text stays in the field and out of the position', () => {
    mount();
    user.type(field(), '8/8 wrong');
    field().blur();
    assert.equal((field() as unknown as { value: string }).value, '8/8 wrong');
    assert.deepEqual(calls, [['save', FEN]]);
  });

  test('an empty field is not saved', () => {
    mount('   ');
    field().focus();
    field().blur();
    assert.deepEqual(calls, []);
  });

  test('pasting replaces and saves the position', async () => {
    mount();
    await paste(`\n ${FEN} \n`);
    assert.deepEqual(calls, [
      ['set', FEN],
      ['save', FEN]
    ]);
    calls = [];
    await paste('  ');
    assert.deepEqual(calls, []);
  });

  test('an oversized paste is cut at the limit and announced', async () => {
    mount();
    await paste('x'.repeat(MAX_POSITION_LENGTH + 1));
    const kept = 'x'.repeat(MAX_POSITION_LENGTH);
    assert.deepEqual(calls, [
      ['set', kept],
      ['save', kept],
      ['warning', `FEN too long — truncated to ${MAX_POSITION_LENGTH} chars`]
    ]);
    calls = [];
    await paste(kept);
    assert.deepEqual(calls, [
      ['set', kept],
      ['save', kept]
    ]);
  });

  test('a blocked clipboard is reported', async (t) => {
    t.mock.method(navigator.clipboard, 'readText', () =>
      Promise.reject(new Error('denied'))
    );
    mount();
    await paste(FEN);
    assert.deepEqual(calls, [['error', 'Failed to paste from clipboard']]);
  });

  test('names the notation and links to the history', () => {
    mount();
    assert.equal(screen.getAllByText('FEN Notation').length, 1);
    user.click(screen.getByRole('button', { name: 'FEN History' }));
    assert.equal(window.location.pathname, '/fen-history');
    cleanup();
    mount('BeginProblem\nPieces White Ke1 Black Ke8\nEndProblem');
    assert.equal(screen.getAllByText('Fairy position · Popeye').length, 1);
  });
});
