import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';
import { type ComponentProps, createElement as h } from 'react';

import { ExportProgress } from '@/modules/export/ExportProgress';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

type Props = ComponentProps<typeof ExportProgress>;

const base: Props = {
  isExporting: true,
  progress: 60,
  currentFormat: 'png',
  config: null
};
const dialog = (props: Partial<Props> = {}) =>
  h(ExportProgress, { ...base, ...props });
const bar = () => screen.getByRole('progressbar');
const value = () => Number(bar().getAttribute('aria-valuenow'));

describe('the export progress', () => {
  let tick: (ms: number) => void;
  beforeEach((t) => {
    const { timers } = (t as TestContext).mock;
    timers.enable({ apis: ['setInterval'] });
    tick = (ms) => actSync(() => timers.tick(ms));
  });
  afterEach(cleanup);

  test('keeps Escape from reaching the page behind it', (t) => {
    const reached: boolean[] = [];
    const listen = (event: Event) => void reached.push(event.defaultPrevented);
    window.addEventListener('keydown', listen);
    t.after(() => window.removeEventListener('keydown', listen));
    render(dialog());
    user.keyDown(screen.getByRole('dialog'), 'Escape');
    assert.deepEqual(reached, []);
    assert.ok(screen.getByRole('dialog'));
  });

  test('moves every 50 ms, by a third of the way but 2 to 10 at a time', () => {
    render(dialog());
    tick(49);
    assert.equal(value(), 0);
    tick(1);
    assert.equal(value(), 10);
    const steps = [value()];
    while (value() < 60) {
      tick(50);
      steps.push(value());
    }
    assert.deepEqual(
      steps.map((step) => Math.round(step * 100) / 100),
      [10, 20, 30, 40, 46.67, 51.11, 54.07, 56.07, 58.07, 60]
    );
    tick(500);
    assert.equal(value(), 60);
    assert.deepEqual(
      [
        bar().getAttribute('aria-valuemin'),
        bar().getAttribute('aria-valuemax')
      ],
      ['0', '100']
    );
  });

  test('stands still while paused and follows a lower value at once', () => {
    const view = render(dialog());
    tick(100);
    view.rerender(dialog({ isPaused: true }));
    tick(500);
    assert.equal(value(), 20);
    view.rerender(dialog({ progress: 5 }));
    tick(50);
    assert.equal(value(), 5);
  });

  test('starts from zero for the next export', () => {
    const view = render(dialog());
    tick(100);
    assert.equal(value(), 20);
    view.rerender(dialog({ isExporting: false }));
    assert.equal(screen.queryByRole('dialog'), null);
    view.rerender(dialog());
    assert.equal(value(), 0);
  });

  test('offers only the actions it was given', () => {
    const names = () =>
      screen
        .getAllByRole('button')
        .map(
          (button) => button.getAttribute('aria-label') ?? button.textContent
        );
    const view = render(dialog({ onPause: () => {}, onCancel: () => {} }));
    assert.deepEqual(names(), ['Cancel export']);
    view.rerender(
      dialog({ onPause: () => {}, onResume: () => {}, onCancel: () => {} })
    );
    assert.deepEqual(names(), ['Pause export', 'Cancel export']);
    assert.equal(
      screen.getByRole('button', { name: 'Pause export' }).textContent,
      'Pause'
    );
    view.rerender(
      dialog({ onPause: () => {}, onResume: () => {}, isPaused: true })
    );
    assert.deepEqual(names(), ['Resume export']);
    assert.equal(
      screen.getByRole('button', { name: 'Resume export' }).textContent,
      'Resume'
    );
  });
});
