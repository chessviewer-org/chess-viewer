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

const LOOK = {
  flipped: false,
  light: '#f0d9b5',
  dark: '#b58863',
  pieces: 'cburnett'
};
const codeFor = (size: number) =>
  `<iframe src="https://chessviewer.test/embed?fen=8%2F8%2F8%2F8%2F8%2F8%2F8%2FK6k+w+-+-+0+1&amp;orientation=white&amp;light=f0d9b5&amp;dark=b58863&amp;pieces=cburnett" width="${size}" height="${size}" style="border:0;max-width:100%;height:auto;aspect-ratio:1" loading="lazy" title="Chess position"></iframe>`;

interface ShareProps {
  fen: string;
}

function Share({ fen }: ShareProps) {
  const { openShare, shareDialog } = useShareDialog(
    fen,
    (message, type) => notices.push([message, type]),
    LOOK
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

const field = (name: string) => screen.getByRole('group', { name }).textContent;

const isOpen = () => screen.queryByRole('dialog') !== null;

describe('share dialog', () => {
  beforeEach(() => {
    visitPath('/board?tab=1#old');
    clipboard.text = '';
    notices.length = 0;
  });
  afterEach(cleanup);

  test('shows a link that carries only the position', () => {
    open();
    assert.equal(field('Shareable link'), LINK);
  });

  test('links to the whole problem and offers its code', () => {
    const problem =
      'BeginProblem\nStipulation h#2\nPieces White Ke1 CYa1 Black Ke8\nEndProblem';
    open(problem);
    const { hash } = new URL(field('Shareable link'));
    assert.equal(new URLSearchParams(hash.slice(1)).get('position'), problem);
    const code = field('Embed on a website');
    assert.match(
      code,
      /embed\?popeye=BeginProblem%0A.*&amp;shapes=CY-[KQRBNP]\d+"/
    );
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

  test('copies the code for a website in the chosen size', async () => {
    open();
    const code = () => field('Embed on a website');
    const pressed = () =>
      [320, 480, 640].filter(
        (size) =>
          screen
            .getByRole('button', { name: `${size} px` })
            .getAttribute('aria-pressed') === 'true'
      );
    assert.deepEqual([code(), pressed()], [codeFor(480), [480]]);

    user.click(screen.getByRole('button', { name: 'Copy code' }));
    await settle();
    assert.equal(clipboard.text, codeFor(480));
    assert.equal(screen.getAllByRole('button', { name: 'Copied' }).length, 1);
    assert.equal(
      screen.getAllByRole('button', { name: 'Copy link' }).length,
      1
    );

    user.click(screen.getByRole('button', { name: '640 px' }));
    assert.deepEqual([code(), pressed()], [codeFor(640), [640]]);
    assert.equal(screen.queryByRole('button', { name: 'Copied' }), null);
    user.click(screen.getByRole('button', { name: 'Copy code' }));
    await settle();
    assert.equal(clipboard.text, codeFor(640));
    assert.deepEqual(notices, []);
  });

  test('says so when the code could not be copied', async (t) => {
    t.mock.method(navigator.clipboard, 'writeText', () =>
      Promise.reject(new Error('denied'))
    );
    open();
    user.click(screen.getByRole('button', { name: 'Copy code' }));
    await settle();
    assert.deepEqual(notices, [['Could not copy the code', 'error']]);
    assert.equal(screen.queryByRole('button', { name: 'Copied' }), null);
  });

  test('offers no code for broken positions', () => {
    open('8/8/8/8 w - - 0 1');
    assert.equal(screen.queryByRole('button', { name: 'Copy code' }), null);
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
