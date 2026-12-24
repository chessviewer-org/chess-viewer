import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { ColorPickerPanel } from '@/modules/appearance/ColorPicker/components/ColorPickerPanel';

import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

afterEach(cleanup);

const RED = { name: '', light: '#ff0000', dark: '#0000ff' };

function livePicker(initial = RED) {
  const changes: Array<[string, string]> = [];
  render(
    h(ColorPickerPanel, {
      mode: 'live',
      initial,
      onLiveChange: (light: string, dark: string) =>
        void changes.push([light, dark])
    })
  );
  return changes;
}

function field() {
  return screen.getByRole('slider', { name: 'Saturation and brightness' });
}

function hue() {
  return screen.getByRole('slider', { name: 'Hue' });
}

describe('ColorPickerPanel', () => {
  test('shows both square colours and the hue of the light square', () => {
    livePicker();
    assert.ok(screen.getByRole('button', { name: 'Light square #ff0000' }));
    assert.ok(screen.getByRole('button', { name: 'Dark square #0000ff' }));
    assert.equal(hue().value, '0');
    assert.equal(
      field().getAttribute('aria-valuetext'),
      'Saturation 100%, brightness 100%'
    );
  });

  test('moving the hue recolours the light square and reports both colours', () => {
    const changes = livePicker();
    user.type(hue(), '120');
    assert.deepEqual(changes, [['#00ff00', '#0000ff']]);
    assert.ok(screen.getByRole('button', { name: 'Light square #00ff00' }));
  });

  test('edits the dark square once it is chosen', () => {
    const changes = livePicker();
    user.click(screen.getByRole('button', { name: 'Dark square #0000ff' }));
    assert.equal(hue().value, '240');
    user.type(hue(), '0');
    assert.deepEqual(changes, [['#ff0000', '#ff0000']]);
  });

  test('arrow keys step saturation and brightness within their bounds', () => {
    const changes = livePicker();
    user.keyDown(field(), 'ArrowLeft');
    user.keyDown(field(), 'ArrowDown');
    assert.equal(user.keyDown(field(), 'ArrowRight'), false);
    assert.equal(user.keyDown(field(), 'Tab'), true);
    assert.deepEqual(
      changes.map(([light]) => light),
      ['#ff0a0a', '#f50a0a', '#f50000']
    );
    assert.equal(
      field().getAttribute('aria-valuetext'),
      'Saturation 100%, brightness 96%'
    );
  });

  test('black and white keep the hue they were reached from', () => {
    const changes = livePicker({ ...RED, light: '#0000ff' });
    layout(field(), { top: 0, left: 0, width: 100, height: 100 });
    for (const [x, y] of [
      [100, 100],
      [100, 0],
      [0, 0],
      [100, 0]
    ] as const) {
      user.pointer(field(), 'pointerdown', x, y);
      user.pointer(field(), 'pointerup', x, y);
      assert.equal(hue().value, '240');
    }
    assert.deepEqual(
      changes.map(([light]) => light),
      ['#000000', '#0000ff', '#ffffff', '#0000ff']
    );
  });

  test('the hue of a grey square can be chosen before its strength', () => {
    const changes = livePicker({ ...RED, light: '#808080' });
    user.type(hue(), '120');
    assert.equal(hue().value, '120');
    layout(field(), { top: 0, left: 0, width: 100, height: 100 });
    user.pointer(field(), 'pointerdown', 100, 0);
    assert.equal(changes.at(-1)![0], '#00ff00');
    user.type(hue(), '360');
    assert.equal(hue().value, '360');
    user.click(screen.getByRole('button', { name: 'Dark square #0000ff' }));
    assert.equal(hue().value, '240');
  });

  test('dragging over the field picks the colour under the pointer', () => {
    const changes = livePicker();
    layout(field(), { top: 0, left: 0, width: 100, height: 100 });
    user.pointer(field(), 'pointerdown', 50, 25);
    user.pointer(field(), 'pointermove', 200, 200);
    user.pointer(field(), 'pointerup', 200, 200);
    user.pointer(field(), 'pointermove', 0, 0);
    assert.deepEqual(
      changes.map(([light]) => light),
      ['#bf6060', '#000000']
    );
  });

  test('saves a sanitised, length-limited theme name with both colours', () => {
    const saved: string[][] = [];
    render(
      h(ColorPickerPanel, {
        mode: 'save',
        initial: RED,
        onSave: (name: string, light: string, dark: string) =>
          void saved.push([name, light, dark])
      })
    );
    const name = screen.getByRole('textbox', { name: 'Theme name' });
    assert.equal(document.activeElement, name);
    user.type(name, '  Evening<script>  board  ');
    user.click(screen.getByRole('button', { name: 'Save' }));
    assert.deepEqual(saved, [['Evening<sc', '#ff0000', '#0000ff']]);
  });
});
