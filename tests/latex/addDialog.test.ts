import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { clipboard, screen, user } from '@tests/support/domEnvironment';
import { stubProperty } from '@tests/support/globals';

import { projectItem } from './projectMenu';
import {
  diagramCount,
  diagramRows,
  LOYD,
  openAddDialog,
  START,
  studioWithTwoDiagrams
} from './studioFlowSetup';

const status = () =>
  screen.getByRole('dialog').querySelector('[role="status"]')!.textContent;
const submit = () =>
  screen.getByRole('dialog').querySelector('button[type="submit"]')!;
const savedView = () =>
  JSON.parse(sessionStorage.getItem('cv_latex_view') ?? 'null') as {
    tab: string;
    editing: boolean;
  } | null;
const button = (name: string) => screen.getAllByRole('button', { name })[0]!;

async function open() {
  await visit('/latex');
  const box = await openAddDialog();
  await settle();
  return box;
}

describe('the clipboard in the add dialog', () => {
  const allow = (state: string) =>
    stubProperty(navigator, 'permissions', {
      query: () => Promise.resolve({ state })
    });
  afterEach(() => {
    clipboard.text = '';
    Reflect.deleteProperty(navigator, 'permissions');
  });

  test('fills the box by itself only when reading was allowed before', async () => {
    clipboard.text = `${LOYD}\n${START}`;
    allow('prompt');
    assert.equal((await open()).value, '');
    user.keyDown(document.activeElement!, 'Escape');
    await waitFor(() => !screen.queryByRole('dialog'), 'the closed dialog');
    allow('granted');
    const box = await openAddDialog();
    await settle();
    assert.equal(box.value, clipboard.text);
    assert.equal(status(), 'Filled from your clipboard.');
    await waitFor(() => !submit().disabled, 'the positions');
    assert.equal(submit().textContent, 'Add 2 diagrams');
  });

  test('without positions leaves the box empty', async () => {
    clipboard.text = 'a shopping list';
    allow('granted');
    assert.equal((await open()).value, '');
    assert.equal(status(), '');
  });

  test('that is blocked points to the keyboard', async (t) => {
    await open();
    t.mock.method(navigator.clipboard, 'readText', () =>
      Promise.reject(new DOMException('', 'NotAllowedError'))
    );
    user.click(button('Paste'));
    await waitFor(() => status() !== '', 'the hint');
    assert.equal(
      status(),
      'Clipboard access was blocked. Press Ctrl+V in the box instead.'
    );
  });
});

describe('typing into the add dialog', () => {
  test('starts in the box and explains what is wrong', async () => {
    const box = await open();
    assert.equal(document.activeElement, box);
    assert.equal(box.getAttribute('aria-invalid'), null);
    user.type(box, '8/8/8 w - - 0 1 | Author');
    await waitFor(() => status() !== '', 'the problem');
    assert.equal(box.getAttribute('aria-invalid'), 'true');
    assert.equal(
      screen
        .getByRole('dialog')
        .querySelector('[role="status"]')!
        .hasAttribute('data-error'),
      true
    );
    assert.equal(submit().disabled, true);
    user.type(box, '   ');
    await settle(400);
    assert.equal(status(), '');
    assert.equal(submit().disabled, true);
  });

  test('adds one diagram and opens it for editing', async () => {
    const box = await open();
    assert.equal(savedView(), null);
    user.type(box, LOYD);
    await waitFor(() => !submit().disabled, 'the position');
    assert.equal(status(), 'Recognised: 1 position');
    assert.equal(submit().textContent, 'Add diagram');
    user.click(submit());
    await waitFor(() => !screen.queryByRole('dialog'), 'the closed dialog');
    assert.equal(diagramCount(), '1 / 100');
    assert.equal(savedView()?.editing, true);
  });

  test('takes only as many positions as the project can hold', async () => {
    await studioWithTwoDiagrams();
    const lines = Array.from(
      { length: 100 },
      (_, index) => `4k3/8/8/8/8/8/8/4K3 w - - 0 ${index + 1}`
    );
    user.type(await openAddDialog(), lines.join('\n'));
    await waitFor(() => !submit().disabled, 'the positions');
    assert.equal(
      status(),
      'Recognised: 100 positions · 98 fit in this project'
    );
    assert.equal(submit().textContent, 'Add 98 diagrams');
    user.click(submit());
    await waitFor(() => diagramCount() === '100 / 100', 'a full project');
  });

  test('history is offered only when there is some', async () => {
    await open();
    const history = button('From history');
    assert.equal(history.disabled, true);
    assert.equal(
      history.getAttribute('title'),
      'Positions you open in the editor appear in your history.'
    );
  });
});

describe('the studio around the diagrams', () => {
  const key = (name: string, init = {}) =>
    user.keyDown(document.body, name, { ctrlKey: true, ...init });

  test('Ctrl+Z and Ctrl+Y undo and redo adding', async () => {
    await studioWithTwoDiagrams();
    assert.equal(key('z'), false);
    await settle();
    assert.match(
      document.querySelector('main')!.textContent,
      /Start your collection/
    );
    key('y');
    await settle();
    assert.equal(diagramRows().length, 2);
    key('z');
    await settle();
    key('Z', { shiftKey: true });
    await settle();
    assert.equal(diagramRows().length, 2);
  });

  test('New is offered once there is something to keep', async () => {
    const box = await open();
    assert.equal(projectItem('New project').disabled, true);
    user.type(box, LOYD);
    await waitFor(() => !submit().disabled, 'the position');
    user.click(submit());
    await waitFor(() => !screen.queryByRole('dialog'), 'the closed dialog');
    assert.equal(projectItem('New project').disabled, false);
    user.click(screen.getByRole('tab', { name: 'Document' }));
    await settle();
    assert.equal(savedView()?.tab, 'document');
    user.click(projectItem('New project'));
    await settle(50);
    assert.equal(savedView(), null);
    assert.equal(projectItem('New project').disabled, true);
  });

  test('nothing is reported as left out while every diagram is valid', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('tab', { name: 'Document' }));
    await settle();
    assert.equal(document.querySelector('[aria-label$="left out"]'), null);
  });
});
