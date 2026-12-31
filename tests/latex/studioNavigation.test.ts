import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';

import { projectItem } from './projectMenu';
import { diagramRows, studioWithTwoDiagrams } from './studioFlowSetup';

const button = (name: string) => screen.getAllByRole('button', { name })[0]!;
const row = (number: number) =>
  screen
    .getAllByRole('button')
    .find((item) => item.textContent === diagramRows()[number - 1])!;
const hidden = () =>
  ['[data-mobile-hidden]']
    .flatMap((selector) => [...document.querySelectorAll(selector)])
    .map((part) =>
      part.getAttribute('aria-labelledby') === 'diagram-editor-title'
        ? 'editor'
        : 'list'
    );
const heading = () =>
  document.querySelector('#diagram-editor-title')!.textContent;
const tab = () =>
  screen
    .getAllByRole('tab')
    .find((item) => item.getAttribute('aria-selected') === 'true')!.textContent;

describe('on a small screen the studio', () => {
  test('starts empty, without a dialog', async () => {
    await visit('/latex');
    assert.equal(screen.queryByRole('dialog'), null);
    assert.deepEqual(hidden(), []);
  });

  test('shows either the list or the chosen diagram', async () => {
    await studioWithTwoDiagrams();
    await settle();
    assert.deepEqual(hidden(), ['list']);
    user.click(button('Back to all diagrams'));
    await settle();
    assert.deepEqual(hidden(), ['editor']);
    user.click(row(1));
    await settle();
    assert.deepEqual(hidden(), ['list']);
  });
});

describe('walking through the diagrams', () => {
  test('goes to the neighbour and stops at both ends', async () => {
    await studioWithTwoDiagrams();
    user.click(row(1));
    await settle();
    const first = heading();
    const ends = () =>
      ['Previous diagram', 'Next diagram'].map((name) => button(name).disabled);
    assert.deepEqual(ends(), [true, false]);
    user.click(button('Next diagram'));
    await settle();
    assert.notEqual(heading(), first);
    assert.deepEqual(ends(), [false, true]);
    user.click(button('Previous diagram'));
    await settle();
    assert.equal(heading(), first);
  });
});

test('an opened project starts at its diagrams', async () => {
  await studioWithTwoDiagrams();
  user.click(projectItem('New project'));
  await settle(100);
  user.click(screen.getByRole('tab', { name: 'Document' }));
  await settle();
  assert.equal(tab(), 'Document');
  user.click(projectItem('Saved projects'));
  await waitFor(
    () => screen.queryByRole('button', { name: 'Open' }),
    'the saved project'
  );
  user.click(button('Open'));
  await waitFor(() => !screen.queryByRole('dialog'), 'the opened project');
  assert.equal(tab(), 'Diagrams2');
});
