import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { CommandBar } from '@/modules/editor/components/CommandBar';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { actAsync, actSync } from '@tests/support/dom';
import {
  cleanup,
  mediaFeatures,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

beforeEach(async () => {
  await resetBrowser();
  mediaFeatures.add('(any-pointer: fine)');
});
afterEach(cleanup);

const COPIED = 1500;
const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';

const fen = () =>
  String(screen.getByRole('textbox', { name: 'FEN notation input' }).value);
const button = (name: RegExp | string) =>
  screen.getAllByRole('button', { name })[0]!;
const press = async (name: RegExp | string) => {
  user.click(button(name));
  await settle();
};
const square = (row: number, col: number) =>
  document.querySelector(`[data-row="${row}"][data-col="${col}"]`)!;
const pressed = (name: string) => button(name).getAttribute('aria-pressed');

async function editorWith(position: string, path = '/') {
  await visit(path);
  user.type(
    screen.getByRole('textbox', { name: 'FEN notation input' }),
    position
  );
  await settle(100);
}

describe('editor board tools', () => {
  test('the eraser removes the clicked piece and undo brings it back', async () => {
    await editorWith(LOYD);
    await press('Erase');
    assert.equal(pressed('Erase'), 'true');
    user.click(square(7, 7));
    await settle(100);
    assert.equal(fen().split(' ')[0], '8/8/8/8/8/8/4k3/4K3');
    await press('Undo last change');
    assert.equal(fen(), LOYD);
    await press('Redo last change');
    assert.equal(fen().split(' ')[0], '8/8/8/8/8/8/4k3/4K3');
  });

  test('enforcing the rules switches the eraser off and says why', async () => {
    await editorWith(LOYD);
    await press('Erase');
    user.click(screen.getByRole('checkbox', { name: /Enforce chess rules/ }));
    await settle();
    assert.equal(button('Erase').disabled, true);
    assert.equal(
      button('Erase').getAttribute('title'),
      'Turn off Enforce chess rules to edit the position.'
    );
    assert.equal(pressed('Erase'), 'false');
  });

  test('flipping turns the board around', async () => {
    await editorWith(LOYD);
    const first = () =>
      document.querySelector('[data-row][data-col]')!.getAttribute('data-row');
    assert.equal(first(), '0');
    await press('Flip board orientation');
    assert.equal(first(), '7');
  });
});

describe('position details', () => {
  test('changing the side to move updates the position, cancelling does not', async () => {
    await editorWith(LOYD);
    await press(/^Position Details/);
    assert.notEqual(screen.queryByRole('dialog'), null);
    await press('Cancel');
    assert.equal(screen.queryByRole('dialog'), null);
    assert.equal(fen(), LOYD);
    await press(/^Position Details/);
    await press('Black');
    await press('Apply');
    assert.equal(screen.queryByRole('dialog'), null);
    assert.equal(fen().split(' ')[1], 'b');
    assert.match(button(/^Position Details/).textContent, /Black to move/);
  });
});

describe('piece palette', () => {
  test('a chosen piece is placed on the clicked square', async () => {
    await editorWith(LOYD);
    const queen = await waitFor(
      () =>
        screen
          .getAllByRole('button', { name: 'Place White Queen' })
          .find((entry) => !entry.disabled),
      'the loaded palette'
    );
    user.click(queen);
    await settle();
    user.click(square(0, 0));
    await settle(100);
    assert.equal(fen().split(' ')[0], 'Q7/8/8/8/8/8/4k3/4K2R');
  });
});

describe('command bar', () => {
  test('says that the image was copied for a moment, or stays silent', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let works = false;
    const nothing = () => {};
    render(
      h(CommandBar, {
        onUndo: nothing,
        onRedo: nothing,
        canUndo: false,
        canRedo: false,
        onFlip: nothing,
        onCopyImage: () => Promise.resolve(works),
        onShare: nothing,
        onDownload: nothing,
        onToggleAnalysis: nothing,
        analysisOpen: false,
        analysisPanelId: 'analysis'
      })
    );
    const copy = () => screen.getByRole('button', { name: /image/ });
    const click = async () => {
      user.click(copy());
      await actAsync(() => Promise.resolve());
    };
    await click();
    assert.equal(copy().getAttribute('title'), 'Copy image');
    works = true;
    await click();
    assert.equal(copy().getAttribute('title'), 'Copied');
    actSync(() => t.mock.timers.tick(COPIED - 1));
    assert.equal(copy().getAttribute('title'), 'Copied');
    actSync(() => t.mock.timers.tick(1));
    assert.equal(copy().getAttribute('title'), 'Copy image');
  });
});
