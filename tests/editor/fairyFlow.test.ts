import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

function mainText() {
  return document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');
}

function field(placeholder: string) {
  const input = document.querySelector<HTMLInputElement>(
    `input[placeholder="${placeholder}"]`
  );
  assert.ok(input, placeholder);
  return input;
}

async function openProblem() {
  await visit('/fairy-chess');
  user.click(screen.getByRole('tab', { name: 'Problem' }));
  await settle(50);
}

function options() {
  return screen
    .getAllByRole('option')
    .map((option) => [
      option.textContent.split('Combine')[0],
      option.getAttribute('aria-selected')
    ]);
}

describe('Fairy problem conditions', () => {
  test('searches the conditions and highlights the first match', async () => {
    await openProblem();
    const search = field('Search conditions…');
    user.type(search, 'circe');
    await settle();
    assert.equal(search.getAttribute('role'), 'combobox');
    assert.equal(search.getAttribute('aria-expanded'), 'true');
    assert.deepEqual(options().slice(0, 3), [
      ['Circe', 'true'],
      ['CirceAssassin', 'false'],
      ['CirceClone', 'false']
    ]);
  });

  test('picks a condition with the keyboard and removes its chip', async () => {
    await openProblem();
    const search = field('Search conditions…');
    user.type(search, 'circe');
    await settle();
    user.keyDown(search, 'ArrowDown');
    await settle();
    assert.deepEqual(options().slice(0, 2), [
      ['Circe', 'false'],
      ['CirceAssassin', 'true']
    ]);
    user.keyDown(search, 'Enter');
    await settle();
    assert.ok(screen.getByRole('button', { name: 'Remove CirceAssassin' }));
    assert.match(mainText(), /Changes are not on the board yet\./);
    user.click(screen.getByRole('button', { name: 'Remove CirceAssassin' }));
    await settle();
    assert.equal(
      screen.queryByRole('button', { name: 'Remove CirceAssassin' }),
      null
    );
  });

  test('applies the edited problem and leaves nothing pending', async () => {
    await openProblem();
    assert.match(mainText(), /The board shows this problem\./);
    user.type(field('For example #2'), '#3');
    await settle();
    assert.match(mainText(), /Changes are not on the board yet\./);
    user.click(screen.getByRole('button', { name: 'Apply to board' }));
    await settle();
    assert.doesNotMatch(mainText(), /Changes are not on the board yet\./);
    assert.match(mainText(), /Fairy position · Popeye/);
  });

  test('discards an edit and restores the last applied problem', async () => {
    await openProblem();
    const stipulation = field('For example #2');
    user.type(stipulation, 'h#2');
    await settle();
    user.click(screen.getByRole('button', { name: 'Discard' }));
    await settle();
    assert.equal(field('For example #2').value, '');
    assert.match(mainText(), /The board shows this problem\./);
  });
});

describe('Named fairy piece catalogue', () => {
  async function openCatalogue() {
    await visit('/fairy-chess');
    user.click(screen.getByRole('tab', { name: /^Named pieces/ }));
    await settle();
    return document.querySelector('section[aria-label="Named pieces"]')!;
  }

  function tiles(section: Element) {
    return [...section.querySelectorAll('[role="toolbar"] button')].map(
      (tile) => tile.getAttribute('aria-label')
    );
  }

  test('searches pieces by name and explains an empty result', async () => {
    const section = await openCatalogue();
    const search = screen.getByLabelText('Search named pieces');
    user.type(search, 'grass');
    await settle();
    assert.deepEqual(tiles(section), [
      'Place Contra grasshopper (CG), White',
      'Place Doublegrasshopper (DG), White',
      'Place Grasshopper (G), White',
      'Place Grasshopper-2 (G2), White',
      'Place Grasshopper-3 (G3), White'
    ]);
    user.type(search, 'zzz');
    await settle();
    assert.deepEqual(tiles(section), []);
    assert.match(section.textContent, /No pieces match “zzz”\./);
    user.click(
      screen.getByRole('button', { name: 'Clear search named pieces' })
    );
    await settle();
    assert.equal(search.value, '');
    assert.ok(tiles(section).length > 5);
  });

  test('selecting a piece marks only that tile as pressed', async () => {
    const section = await openCatalogue();
    user.type(screen.getByLabelText('Search named pieces'), 'grass');
    await settle();
    user.click(
      screen.getByRole('button', { name: 'Place Grasshopper (G), White' })
    );
    await settle();
    assert.deepEqual(
      [
        ...section.querySelectorAll(
          '[role="toolbar"] button[aria-pressed="true"]'
        )
      ].map((tile) => tile.getAttribute('aria-label')),
      ['Place Grasshopper (G), White']
    );
  });

  test('attributes prefix every tile and are counted on the filter button', async () => {
    const section = await openCatalogue();
    user.type(screen.getByLabelText('Search named pieces'), 'grasshopper-2');
    await settle();
    user.click(screen.getByRole('button', { name: /^Attributes/ }));
    await settle();
    const group = screen.getByRole('group', {
      name: 'Attributes for named pieces'
    });
    const first = group.querySelector('button')!;
    assert.equal(first.textContent, 'Royal');
    user.click(first);
    await settle();
    assert.equal(first.getAttribute('aria-pressed'), 'true');
    assert.equal(
      screen.getByRole('button', { name: /^Attributes/ }).textContent,
      'Attributes1'
    );
    assert.deepEqual(tiles(section), ['Place Royal Grasshopper-2 (G2), White']);
    user.click(screen.getByRole('button', { name: 'Clear' }));
    await settle();
    assert.deepEqual(tiles(section), ['Place Grasshopper-2 (G2), White']);
  });

  test('arrow keys page through the catalogue', async () => {
    const section = await openCatalogue();
    const grid = screen.getByRole('toolbar', { name: 'Named fairy pieces' });
    const firstPage = tiles(section);
    user.keyDown(grid, 'ArrowRight');
    await settle();
    const secondPage = tiles(section);
    assert.notDeepEqual(secondPage, firstPage);
    assert.equal(
      secondPage.some((label) => firstPage.includes(label)),
      false
    );
    user.keyDown(grid, 'ArrowLeft');
    await settle();
    assert.deepEqual(tiles(section), firstPage);
  });
});

describe('Fairy problem fields', () => {
  function chips() {
    return screen
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? '')
      .filter((label) => label.startsWith('Remove '))
      .map((label) => label.slice('Remove '.length));
  }

  async function withCondition() {
    await openProblem();
    const search = field('Search conditions…');
    user.type(search, 'circeassassin');
    await settle();
    user.keyDown(search, 'Enter');
    await settle();
  }

  test('picks a common stipulation from the list with the keyboard', async () => {
    await openProblem();
    const stipulation = field('For example #2');
    user.click(stipulation);
    await settle();
    assert.equal(stipulation.getAttribute('aria-expanded'), 'true');
    user.keyDown(stipulation, 'ArrowDown');
    user.keyDown(stipulation, 'ArrowDown');
    user.keyDown(stipulation, 'ArrowUp');
    await settle();
    assert.equal(
      document.getElementById(
        stipulation.getAttribute('aria-activedescendant')!
      )!.textContent,
      '#3Mate in 3'
    );
    user.keyDown(stipulation, 'Enter');
    await settle();
    assert.equal(field('For example #2').value, '#3');
    assert.equal(
      field('For example #2').getAttribute('aria-expanded'),
      'false'
    );
  });

  test('edits a condition chip in place and cancels with Escape', async () => {
    await withCondition();
    assert.deepEqual(chips(), ['CirceAssassin']);
    user.click(screen.getByRole('button', { name: 'CirceAssassin' }));
    await settle();
    const editor = screen.getByLabelText('Parameters for CirceAssassin');
    assert.equal(document.activeElement, editor);
    user.type(editor, 'Madrasi');
    user.keyDown(editor, 'Escape');
    await settle();
    assert.deepEqual(chips(), ['CirceAssassin']);
    user.click(screen.getByRole('button', { name: 'CirceAssassin' }));
    await settle();
    const again = screen.getByLabelText('Parameters for CirceAssassin');
    user.type(again, 'Madrasi');
    user.keyDown(again, 'Enter');
    await settle();
    assert.deepEqual(chips(), ['Madrasi']);
  });

  test('switches the conditions to Popeye text and back to chips', async () => {
    await withCondition();
    user.click(
      screen.getByRole('button', { name: 'Edit conditions as Popeye text' })
    );
    await settle();
    const text = document.querySelector<HTMLTextAreaElement>(
      'textarea[placeholder="One condition per line with its parameters"]'
    )!;
    assert.equal(text.value, 'CirceAssassin');
    user.type(text, 'Madrasi\nCirce');
    user.click(
      screen.getByRole('button', { name: 'Done editing conditions as text' })
    );
    await settle();
    assert.deepEqual(chips(), ['Madrasi', 'Circe']);
  });
});
