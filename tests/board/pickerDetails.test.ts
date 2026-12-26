import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from 'problemist';
import { createElement as h, useState } from 'react';

import { BoardStylePanel } from '@/modules/appearance/BoardStyle/BoardStylePanel';
import { BoardThemePicker } from '@/modules/appearance/ColorPicker/components/BoardThemePicker';
import { ColorPickerPanel } from '@/modules/appearance/ColorPicker/components/ColorPickerPanel';
import { useResponsiveGrid } from '@/modules/appearance/ColorPicker/components/hooks/useResponsiveGrid';
import { SaturationField } from '@/modules/appearance/ColorPicker/components/SaturationField';
import { BUILT_IN_TILES } from '@/modules/appearance/ColorPicker/components/themeTiles';

import { renderHook } from '@tests/support/dom';
import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

const press = (name: string) =>
  user.click(screen.getByRole('button', { name }));
const names = () =>
  [...document.querySelectorAll('[aria-label="Board themes"] li')].map(
    ({ textContent }) => textContent
  );
const all = BUILT_IN_TILES.map(({ name }) => name);
const tab = (name: string) => screen.getByRole('tab', { name });
const hue = () => screen.getByRole('slider', { name: 'Hue' });
const field = () =>
  screen.getByRole('slider', { name: 'Saturation and brightness' });

function Picker() {
  const [[light, dark], setPair] = useState([
    DEFAULT_LIGHT_SQUARE,
    DEFAULT_DARK_SQUARE
  ]);
  return h(BoardThemePicker, {
    lightSquare: light,
    darkSquare: dark,
    onApply: (nextLight: string, nextDark: string) =>
      setPair([nextLight, nextDark])
  });
}

function openPicker(width: number) {
  render(h(Picker, null));
  resize(width);
}
const resize = (width: number) =>
  layout(document.querySelector('.pickerContainer')!, {
    top: 0,
    left: 0,
    width,
    height: 200
  });
const chosenPage = () =>
  document
    .querySelector('[aria-label="Board theme pages"] [aria-current="page"]')
    ?.getAttribute('aria-label') ?? null;

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  restoreStubs();
});

describe('the pages of the theme picker', () => {
  test('hold every theme once and the add button last', () => {
    openPicker(300);
    assert.deepEqual(names(), all.slice(0, 15));
    press('Next page');
    assert.deepEqual(names(), [...all.slice(15), 'Add']);
    assert.equal(chosenPage(), 'Page 2 of 2');
    assert.equal(document.querySelectorAll('.paginationWrapper').length, 1);
  });

  test('keep one place for the add button and no more', () => {
    const pagesWith = (count: number) => {
      const saved = Array.from({ length: count - all.length }, (_, id) => ({
        id,
        name: `Own ${id}`,
        light: '#ffffff',
        dark: `#0000${id + 10}`
      }));
      localStorage.setItem('custom-theme-presets', JSON.stringify(saved));
      openPicker(300);
      const page = chosenPage();
      cleanup();
      return page;
    };
    assert.deepEqual(
      [pagesWith(29), pagesWith(30)],
      ['Page 1 of 2', 'Page 1 of 3']
    );
  });

  test('are laid out for a common width before they are measured', () => {
    const hook = renderHook(() =>
      useResponsiveGrid({ current: null }, undefined)
    );
    assert.deepEqual(hook.current, { cols: 8, rows: 4 });
    hook.unmount();
  });

  test('disappear when everything fits', () => {
    openPicker(700);
    assert.deepEqual(names(), [...all, 'Add']);
    assert.equal(document.querySelectorAll('.paginationWrapper').length, 0);
  });

  test('start again when Presets is chosen', () => {
    openPicker(300);
    press('Next page');
    user.click(tab('Presets'));
    assert.equal(chosenPage(), 'Page 1 of 2');
  });

  test('stay where the editor was opened', () => {
    openPicker(300);
    press('Next page');
    press('Create a custom theme');
    press('Close and return to presets');
    assert.equal(chosenPage(), 'Page 2 of 2');
  });
});

describe('the tabs of the theme picker', () => {
  const classes = () =>
    ['Presets', 'Custom'].map((name) => tab(name).className.trim());

  test('mark the open one and stand on both sides of a line', () => {
    openPicker(300);
    assert.deepEqual(classes(), [
      'tabBtn tabBtnActive',
      'tabBtn tabBtnInactive'
    ]);
    const list = screen.getByRole('tablist');
    assert.deepEqual(
      [...list.children].map((child) => child.className.split(' ')[0]),
      ['tabBtn', 'tabSeparator', 'tabBtn']
    );
    user.click(tab('Custom'));
    assert.deepEqual(classes(), [
      'tabBtn tabBtnInactive',
      'tabBtn tabBtnActive'
    ]);
    assert.equal(document.querySelectorAll('.saveTargetHeader').length, 0);
    assert.equal(document.querySelectorAll('.saveTargetCard').length, 0);
  });

  test('are away only while a theme is edited', () => {
    const hidden = () => document.querySelectorAll('.tabListHidden').length;
    openPicker(300);
    assert.equal(hidden(), 0);
    press('Next page');
    press('Create a custom theme');
    assert.equal(hidden(), 1);
    assert.equal(document.querySelectorAll('.saveTargetCard').length, 1);
    press('Close and return to presets');
    assert.equal(hidden(), 0);
    press('Create a custom theme');
    user.type(hue(), '200');
    press('Save');
    assert.equal(hidden(), 0);
    user.click(tab('Custom'));
    assert.equal(document.querySelectorAll('.saveTargetHeader').length, 0);
  });

  test('a refused theme does not explain itself in the next editor', () => {
    openPicker(300);
    press('Next page');
    press('Create a custom theme');
    press('Save');
    assert.equal(screen.getAllByRole('alert').length, 1);
    press('Close and return to presets');
    press('Create a custom theme');
    assert.equal(screen.queryByRole('alert'), null);
  });
});

describe('a theme tile', () => {
  test('shows its colours and a check when it is the current one', () => {
    openPicker(700);
    const [current, other] = BUILT_IN_TILES.filter(
      ({ light, dark }, index) =>
        index === 0 ||
        (light !== DEFAULT_LIGHT_SQUARE && dark !== DEFAULT_DARK_SQUARE)
    );
    const tile = (name: string) =>
      screen.getByRole('button', { name: `Apply ${name} theme` });
    const checks = () =>
      BUILT_IN_TILES.filter(({ name }) =>
        tile(name).querySelector('.selected')
      ).map(({ name }) => name);
    const start = BUILT_IN_TILES.find(
      ({ light, dark }) =>
        light === DEFAULT_LIGHT_SQUARE && dark === DEFAULT_DARK_SQUARE
    )!;
    assert.deepEqual(checks(), [start.name]);
    const next = current === start ? other! : current!;
    press(`Apply ${next.name} theme`);
    assert.deepEqual(checks(), [next.name]);
  });

  test('the hatched pattern is switched on and off', () => {
    openPicker(300);
    const pattern = () =>
      screen.getByRole('switch', { name: /^Hatched dark squares/ });
    const on = () =>
      pattern().getAttribute('aria-checked') ?? String(pattern().checked);
    assert.equal(on(), 'false');
    user.click(pattern());
    assert.equal(on(), 'true');
    user.click(pattern());
    assert.equal(on(), 'false');
  });
});

describe('the colour panel', () => {
  const open = (mode: 'live' | 'save') =>
    render(
      h(ColorPickerPanel, {
        mode,
        initial: { name: '', light: '#ff0000', dark: '#0000ff' }
      })
    );

  test('marks the square that is being coloured', () => {
    open('live');
    const squares = () =>
      [...document.querySelectorAll('.squareBtn')].map((button) => [
        button.getAttribute('aria-label'),
        button.getAttribute('aria-pressed'),
        button.className
      ]);
    assert.deepEqual(squares(), [
      ['Light square #ff0000', 'true', 'squareBtn squareBtnActive'],
      ['Dark square #0000ff', 'false', 'squareBtn squareBtnInactive']
    ]);
    press('Dark square #0000ff');
    user.type(hue(), '120');
    assert.deepEqual(squares(), [
      ['Light square #ff0000', 'false', 'squareBtn squareBtnInactive'],
      ['Dark square #00ff00', 'true', 'squareBtn squareBtnActive']
    ]);
  });

  test('has a full circle of hues and a field for its place', () => {
    open('live');
    assert.deepEqual(
      ['min', 'max'].map((name) => hue().getAttribute(name)),
      ['0', '360']
    );
    assert.equal(field().className, 'field saturationFieldLive');
    cleanup();
    open('save');
    assert.equal(field().className, 'field saturationFieldSave');
  });
});

describe('the saturation field', () => {
  function open(s = 0.25, v = 0.75) {
    const picked: number[][] = [];
    render(
      h(SaturationField, {
        hue: 0.5,
        s,
        v,
        className: 'here',
        onChange: (...next) => void picked.push(next)
      })
    );
    layout(field(), { top: 40, left: 20, width: 200, height: 100 });
    return picked;
  }

  test('describes and shows the chosen point', () => {
    open();
    assert.deepEqual(
      [
        'aria-valuemin',
        'aria-valuemax',
        'aria-valuenow',
        'aria-valuetext',
        'tabindex'
      ].map((name) => field().getAttribute(name)),
      ['0', '100', '25', 'Saturation 25%, brightness 75%', '0']
    );
    const thumb = field().querySelector('.thumb')! as unknown as HTMLElement;
    assert.deepEqual([thumb.style.left, thumb.style.top], ['25%', '25%']);
    assert.equal(
      (field() as unknown as HTMLElement).style.backgroundColor,
      '#00ffff'
    );
    cleanup();
    open(1, 0);
    assert.equal(field().getAttribute('aria-valuenow'), '100');
  });

  test('takes the place inside the field, only while it is held', () => {
    const picked = open();
    const captured: string[] = [];
    stubProperty(field(), 'setPointerCapture', ((id: number) =>
      captured.push(`hold ${id}`)) as never);
    stubProperty(field(), 'releasePointerCapture', ((id: number) =>
      captured.push(`release ${id}`)) as never);
    user.pointer(field(), 'pointermove', 120, 90);
    assert.deepEqual(picked, []);
    user.pointer(field(), 'pointerdown', 70, 60);
    assert.deepEqual(captured, ['hold 1']);
    user.pointer(field(), 'pointermove', 500, 500);
    user.pointer(field(), 'pointermove', 0, 0);
    user.pointer(field(), 'pointerup', 0, 0);
    assert.deepEqual(captured, ['hold 1', 'release 1']);
    assert.deepEqual(picked, [
      [0.25, 0.8],
      [1, 0],
      [0, 1]
    ]);
  });

  test('the arrows change one side by four percent and stop at the ends', () => {
    const steps = (s: number, v: number) => {
      const picked = open(s, v);
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])
        assert.equal(user.keyDown(field(), key), false);
      cleanup();
      return picked;
    };
    assert.deepEqual(steps(0.5, 0.5), [
      [0.46, 0.5],
      [0.54, 0.5],
      [0.5, 0.54],
      [0.5, 0.46]
    ]);
    assert.deepEqual(steps(0, 1), [
      [0, 1],
      [0.04, 1],
      [0, 1],
      [0, 0.96]
    ]);
    assert.deepEqual(steps(1, 0), [
      [0.96, 0],
      [1, 0],
      [1, 0.04],
      [1, 0]
    ]);
  });
});

describe('the board style panel', () => {
  test('keeps three rows of themes and two rows of pieces', () => {
    const saved = Array.from({ length: 5 }, (_, id) => ({
      id,
      name: `Own ${id}`,
      light: '#ffffff',
      dark: `#00000${id}`
    }));
    localStorage.setItem('custom-theme-presets', JSON.stringify(saved));
    render(
      h(BoardStylePanel, {
        lightSquare: DEFAULT_LIGHT_SQUARE,
        darkSquare: DEFAULT_DARK_SQUARE,
        pieceStyle: 'cburnett',
        onApplyTheme: () => {},
        onSelectPiece: () => {}
      })
    );
    resize(480);
    assert.equal(names().length, 21);
    const pieces = document.querySelectorAll('[role="toolbar"] .slot').length;
    const columns = getComputedStyle(
      document.querySelector('[role="toolbar"] .grid')!
    ).gridTemplateColumns.split(' ').length;
    assert.equal(pieces, 2 * columns);
  });
});
