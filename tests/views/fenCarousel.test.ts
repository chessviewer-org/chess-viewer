import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';

import { useFenCarousel } from '@/views/advancedFen/hooks/useFenCarousel';

import { actSync, renderHook } from '@tests/support/dom';
import { restoreStubs } from '@tests/support/globals';
import {
  FakeElement,
  installElements,
  press
} from '@tests/support/pageFixtures';
import { browserWindow } from '@tests/support/pagesEnv';

describe('fen carousel', () => {
  afterEach(() => {
    restoreStubs();
    sessionStorage.clear();
  });

  const mount = (count: number, onEscape = () => {}) => {
    installElements();
    return renderHook(
      (p: { count: number; onEscape: () => void }) =>
        useFenCarousel(p.count, p.onEscape),
      { count, onEscape }
    );
  };

  test('starts on the first position, paused, with the default interval', () => {
    const h = mount(3);
    const c = h.current;
    assert.deepEqual(
      [c.currentIndex, c.isPlaying, c.intervalTime, c.showIntervalMenu],
      [0, false, 3, false]
    );
    h.unmount();
  });

  test('next and previous wrap around both ends', () => {
    const h = mount(3);
    const seen: number[] = [];
    for (const move of [
      'previous',
      'previous',
      'next',
      'next',
      'next'
    ] as const) {
      actSync(() => h.current[move]());
      seen.push(h.current.currentIndex);
    }
    assert.deepEqual(seen, [2, 1, 2, 0, 1]);
    h.unmount();
  });

  test('stepping does nothing without positions', () => {
    const h = mount(0);
    actSync(() => h.current.next());
    actSync(() => h.current.previous());
    assert.equal(h.current.currentIndex, 0);
    h.unmount();
  });

  test('a stale index beyond a shrunken list wraps back into range', () => {
    const h = mount(5);
    actSync(() => h.current.setCurrentIndex(4));
    h.rerender({ count: 2, onEscape: () => {} });
    assert.equal(h.current.currentIndex, 4);
    actSync(() => h.current.next());
    assert.equal(h.current.currentIndex, 1);
    actSync(() => h.current.setCurrentIndex(4));
    actSync(() => h.current.previous());
    assert.equal(h.current.currentIndex, 1);
    h.unmount();
  });

  test('arrow keys step and escape calls the handler even when empty', () => {
    let escapes = 0;
    const h = mount(3, () => escapes++);
    actSync(() => void press('ArrowRight'));
    actSync(() => void press('ArrowRight'));
    actSync(() => void press('ArrowLeft'));
    assert.equal(h.current.currentIndex, 1);
    actSync(() => void press('Escape'));
    assert.equal(escapes, 1);
    h.rerender({ count: 0, onEscape: () => escapes++ });
    actSync(() => void press('ArrowRight'));
    actSync(() => void press('Escape'));
    assert.equal(h.current.currentIndex, 1);
    assert.equal(escapes, 2);
    h.unmount();
  });

  test('space toggles play and prevents the default action', () => {
    const h = mount(3);
    let event!: Event;
    actSync(() => {
      event = press(' ');
    });
    assert.equal(event.defaultPrevented, true);
    assert.equal(h.current.isPlaying, true);
    actSync(() => void press(' '));
    assert.equal(h.current.isPlaying, false);
    actSync(() => void press('x'));
    assert.equal(h.current.isPlaying, false);
    h.unmount();
  });

  test('space on a button or link is left to the control', () => {
    const h = mount(3);
    const button = new FakeElement('BUTTON', false, ['button, a']);
    let event!: Event;
    actSync(() => {
      event = press(' ', button);
    });
    assert.equal(event.defaultPrevented, false);
    assert.equal(h.current.isPlaying, false);
    h.unmount();
  });

  test('keys typed into inputs, editable regions and dialogs are ignored', () => {
    let escapes = 0;
    const h = mount(3, () => escapes++);
    const targets = [
      new FakeElement('INPUT'),
      new FakeElement('TEXTAREA'),
      new FakeElement('SELECT'),
      new FakeElement('DIV', true),
      new FakeElement('DIV', false, [
        '[role="dialog"],[role="listbox"],[role="menu"]'
      ])
    ];
    for (const target of targets) {
      actSync(() => void press('ArrowRight', target));
      actSync(() => void press('Escape', target));
    }
    assert.equal(h.current.currentIndex, 0);
    assert.equal(escapes, 0);
    h.unmount();
  });

  test('already handled key events are ignored', () => {
    const h = mount(3);
    const event = new Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value: 'ArrowRight' });
    event.preventDefault();
    actSync(() => void browserWindow.dispatchEvent(event));
    assert.equal(h.current.currentIndex, 0);
    h.unmount();
  });

  test('the key listener is removed on unmount', () => {
    let escapes = 0;
    const h = mount(3, () => escapes++);
    h.unmount();
    press('Escape');
    assert.equal(escapes, 0);
  });

  test('autoplay advances on the chosen interval and stops when paused', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const h = mount(3);
    actSync(() => h.current.togglePlay());
    t.mock.timers.tick(2999);
    assert.equal(h.current.currentIndex, 0);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.currentIndex, 1);
    actSync(() => h.current.toggleIntervalMenu());
    assert.equal(h.current.showIntervalMenu, true);
    actSync(() => h.current.selectInterval(1));
    assert.equal(h.current.showIntervalMenu, false);
    assert.equal(h.current.intervalTime, 1);
    actSync(() => t.mock.timers.tick(1000));
    assert.equal(h.current.currentIndex, 2);
    actSync(() => h.current.togglePlay());
    actSync(() => t.mock.timers.tick(5000));
    assert.equal(h.current.currentIndex, 2);
    h.unmount();
  });

  test('autoplay stops when the list empties and on unmount', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const h = mount(3);
    actSync(() => h.current.togglePlay());
    h.rerender({ count: 0, onEscape: () => {} });
    actSync(() => t.mock.timers.tick(10000));
    assert.equal(h.current.currentIndex, 0);
    h.rerender({ count: 3, onEscape: () => {} });
    h.unmount();
    t.mock.timers.tick(10000);
    assert.equal(h.current.currentIndex, 0);
  });
});
