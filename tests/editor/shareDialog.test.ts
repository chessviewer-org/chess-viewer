import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { useShareDialog } from '@/modules/editor/hooks/useShareDialog';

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
const LINK =
  'https://chessviewer.test/board#position=8%2F8%2F8%2F8%2F8%2F8%2F8%2FK6k+w+-+-+0+1';

const notices: Array<[string, string]> = [];

function Share({ fen }: { fen: string }) {
  const { openShare, shareDialog } = useShareDialog(fen, (message, type) =>
    notices.push([message, type])
  );
  return h(
    'div',
    null,
    h('button', { type: 'button', onClick: openShare }, 'Share'),
    shareDialog
  );
}

function open(fen = FEN) {
  render(h(Share, { fen }));
  assert.equal(screen.queryByRole('dialog') === null, true);
  user.click(screen.getByRole('button', { name: 'Share' }));
  return screen.getByRole('dialog', { name: 'Share position' });
}

const isOpen = () => screen.queryByRole('dialog') !== null;

describe('share dialog', () => {
  beforeEach(() => {
    visitPath('/board?tab=1#old');
    clipboard.text = '';
    notices.length = 0;
  });
  afterEach(cleanup);

  test('shows a link that carries only the position', () => {
    const text = open().textContent;
    assert.ok(text.includes(LINK), text);
    assert.ok(text.includes(`FEN${FEN}`), text);
  });

  test('names a Popeye problem as Popeye', () => {
    const problem =
      'BeginProblem\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem';
    assert.ok(open(problem).textContent.includes(`Popeye${problem}`));
  });

  test('copies the link and confirms on the button', async () => {
    open();
    user.click(screen.getByRole('button', { name: 'Copy link' }));
    await settle();
    assert.equal(clipboard.text, LINK);
    assert.equal(screen.getAllByRole('button', { name: 'Copied' }).length, 1);
    assert.deepEqual(notices, []);
  });

  test('reports a refused clipboard and does not claim success', async (t) => {
    t.mock.method(navigator.clipboard, 'writeText', () =>
      Promise.reject(new Error('denied'))
    );
    open();
    user.click(screen.getByRole('button', { name: 'Copy link' }));
    await settle();
    assert.deepEqual(notices, [['Could not copy link', 'error']]);
    assert.equal(screen.getAllByRole('button', { name: 'Copied' }).length, 0);
  });

  test('closes from the button, the backdrop and Escape only', () => {
    const dialog = open();
    user.click(dialog);
    assert.equal(isOpen(), true);
    user.click(screen.getByRole('button', { name: 'Close share dialog' }));
    assert.equal(isOpen(), false);

    user.click(screen.getByRole('button', { name: 'Share' }));
    user.click(screen.getByRole('dialog').parentElement!);
    assert.equal(isOpen(), false);

    user.click(screen.getByRole('button', { name: 'Share' }));
    user.keyDown(screen.getByRole('dialog'), 'Enter');
    assert.equal(isOpen(), true);
    user.keyDown(screen.getByRole('dialog'), 'Escape');
    return settle().then(() => assert.equal(isOpen(), false));
  });
});
