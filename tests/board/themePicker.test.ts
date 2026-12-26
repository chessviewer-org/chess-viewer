import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from 'problemist';
import { createElement as h, useState } from 'react';

import { BoardThemePicker } from '@/modules/appearance/ColorPicker/components/BoardThemePicker';
import { BUILT_IN_TILES } from '@/modules/appearance/ColorPicker/components/themeTiles';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let applied: string[][] = [];

function Picker() {
  const [pair, setPair] = useState([DEFAULT_LIGHT_SQUARE, DEFAULT_DARK_SQUARE]);
  return h(BoardThemePicker, {
    lightSquare: pair[0]!,
    darkSquare: pair[1]!,
    onApply: (light: string, dark: string) => {
      applied.push([light, dark]);
      setPair([light, dark]);
    }
  });
}

const press = (name: string | RegExp) =>
  user.click(screen.getByRole('button', { name }));
const tab = () =>
  screen
    .getAllByRole('tab')
    .find((item) => item.getAttribute('aria-selected') === 'true')!.textContent;
const themes = () =>
  [...document.querySelectorAll('[aria-label="Board themes"] li')].map(
    (item) => item.textContent
  );
const hue = () => screen.getByRole('slider', { name: 'Hue' });
const alert = () => screen.queryByRole('alert')?.textContent ?? null;
const lastPage = () => {
  const last = screen
    .getAllByRole('button')
    .reverse()
    .find((item) =>
      /page.*\d|\d.*page/i.test(item.getAttribute('aria-label') ?? '')
    );
  user.click(last!);
};

function addTheme(name: string, turn: string) {
  lastPage();
  press('Create a custom theme');
  user.type(hue(), turn);
  user.type(screen.getByRole('textbox', { name: 'Theme name' }), name);
  press('Save');
}

describe('the board theme picker', () => {
  beforeEach(() => {
    localStorage.clear();
    applied = [];
  });
  afterEach(cleanup);

  test('applies a preset', () => {
    render(h(Picker, null));
    const { light, dark, name } = BUILT_IN_TILES[1]!;
    press(new RegExp(`^Apply ${name} theme`));
    assert.deepEqual(applied, [[light, dark]]);
    assert.equal(themes().length, 15);
  });

  test('a new theme is applied, kept and shown on its page', () => {
    render(h(Picker, null));
    addTheme('Mine', '200');
    assert.equal(tab(), 'Presets');
    assert.deepEqual(themes().slice(-2), ['Mine', 'Add']);
    const [light] = applied.at(-1)!;
    assert.notEqual(light, DEFAULT_LIGHT_SQUARE);
    assert.equal(applied.at(-1)![1], DEFAULT_DARK_SQUARE);
  });

  test('refuses colours it already has until they are changed', () => {
    render(h(Picker, null));
    lastPage();
    press('Create a custom theme');
    press('Save');
    assert.match(alert() ?? '', /^This color pair already exists: ".+"$/);
    user.type(hue(), '200');
    assert.equal(alert(), null);
    press('Save');
    assert.equal(themes().includes('Custom 1'), true);
  });

  test('closing the editor returns to the page it was opened from', () => {
    render(h(Picker, null));
    addTheme('Mine', '200');
    const page = themes();
    press('Edit Mine');
    assert.equal(document.body.textContent.includes('Edit theme'), true);
    press('Close and return to presets');
    assert.deepEqual(themes(), page);
    cleanup();
    render(h(Picker, null));
    lastPage();
    assert.deepEqual(themes(), page);
    press('Edit Mine');
    press('Close and return to presets');
    assert.deepEqual(themes(), page);
  });

  test('closing the editor gives the board its colours back', () => {
    render(h(Picker, null));
    const start = [DEFAULT_LIGHT_SQUARE, DEFAULT_DARK_SQUARE];
    const edit = (side: RegExp) => {
      lastPage();
      press('Create a custom theme');
      press(side);
      user.type(hue(), '200');
      assert.notDeepEqual(applied.at(-1), start);
      press('Close and return to presets');
      assert.deepEqual(applied.at(-1), start);
    };
    edit(/^Light square/);
    edit(/^Dark square/);
    assert.equal(applied.length, 4);
    press('Create a custom theme');
    press('Close and return to presets');
    assert.equal(applied.length, 4);
  });

  test('an edited theme keeps its place under the new name', () => {
    render(h(Picker, null));
    addTheme('Mine', '200');
    press('Edit Mine');
    user.type(screen.getByRole('textbox', { name: 'Theme name' }), 'Yours');
    press('Save');
    assert.deepEqual(themes().slice(-2), ['Yours', 'Add']);
    press('Delete Yours');
    assert.equal(themes().includes('Yours'), false);
  });

  test('Custom changes the board at once, without a name', () => {
    render(h(Picker, null));
    user.click(screen.getByRole('tab', { name: 'Custom' }));
    assert.equal(screen.queryByRole('textbox', { name: 'Theme name' }), null);
    assert.equal(document.body.textContent.includes('New theme'), false);
    user.type(hue(), '200');
    assert.equal(applied.length, 1);
    user.click(screen.getByRole('tab', { name: 'Presets' }));
    assert.equal(themes().length, 15);
  });
});
