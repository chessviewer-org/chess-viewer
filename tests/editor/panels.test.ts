import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useAnalysisPanel } from '@/modules/editor/hooks/useAnalysisPanel';
import { usePanelCloseMotion } from '@/modules/editor/hooks/usePanelCloseMotion';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import {
  fakeDocument,
  FakeElement,
  fakeWindow
} from '@tests/support/editorEnv';
import { stubGlobal } from '@tests/support/globals';

import { track } from './editorSetup';

describe('useAnalysisPanel', () => {
  const mount = (variant = 'standard') => {
    const calls: string[] = [];
    const h = track(
      renderHook(() =>
        useAnalysisPanel(variant, {
          clearSelection: () => calls.push('selection'),
          clearAnimation: () => calls.push('animation')
        })
      )
    );
    return { h, calls };
  };
  const state = (h: { current: ReturnType<typeof useAnalysisPanel> }) => [
    h.current.open,
    h.current.mounted,
    h.current.closing
  ];

  test('starts closed and unmounted', () => {
    const { h } = mount();
    assert.deepStrictEqual(state(h), [false, false, false]);
  });

  test('restores the stored open flag per variant', () => {
    localStorage.setItem('analysis-open-fairy', 'true');
    assert.equal(mount('fairy').h.current.open, true);
    assert.equal(mount('standard').h.current.open, false);
  });

  test('toggle opens, mounts, clears the selection and persists', () => {
    const { h, calls } = mount();
    actSync(() => h.current.toggle());
    assert.deepStrictEqual(state(h), [true, true, false]);
    assert.deepStrictEqual(calls, ['selection']);
    h.unmount();
    assert.equal(localStorage.getItem('analysis-open-standard'), 'true');
  });

  test('toggle while open animates the close for 180ms', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h, calls } = mount();
    actSync(() => h.current.toggle());
    calls.length = 0;
    actSync(() => h.current.toggle());
    assert.deepStrictEqual(state(h), [true, true, true]);
    assert.deepStrictEqual(calls, ['selection', 'animation']);
    actSync(() => t.mock.timers.tick(179));
    assert.deepStrictEqual(state(h), [true, true, true]);
    actSync(() => t.mock.timers.tick(1));
    assert.deepStrictEqual(state(h), [false, true, false]);
  });

  test('toggling during the close cancels it and reopens', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.toggle());
    actSync(() => t.mock.timers.tick(100));
    actSync(() => h.current.toggle());
    assert.deepStrictEqual(state(h), [true, true, false]);
    actSync(() => t.mock.timers.tick(500));
    assert.deepStrictEqual(state(h), [true, true, false]);
  });

  test('unmounting clears the pending close timer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const closeTimers: unknown[] = [];
    const cleared: unknown[] = [];
    const realSet = globalThis.setTimeout;
    const realClear = globalThis.clearTimeout;
    stubGlobal('setTimeout', (fn: () => void, ms?: number) => {
      const id = realSet(fn, ms);
      if (ms === 180) closeTimers.push(id);
      return id;
    });
    stubGlobal('clearTimeout', (id: Parameters<typeof clearTimeout>[0]) => {
      cleared.push(id);
      realClear(id);
    });
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.toggle());
    assert.equal(closeTimers.length, 1);
    cleared.length = 0;
    h.unmount();
    assert.equal(cleared.includes(closeTimers[0]), true);
  });

  test('reduced motion closes immediately', () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h, calls } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.close());
    assert.deepStrictEqual(state(h), [false, true, false]);
    assert.deepStrictEqual(calls, ['selection', 'animation']);
  });

  test('system reduced-motion preference is honoured', () => {
    fakeWindow.reduceMotion = true;
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.close());
    assert.deepStrictEqual(state(h), [false, true, false]);
  });

  test('a forced full-motion preference overrides the system setting', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    fakeWindow.reduceMotion = true;
    localStorage.setItem('cv_reduced_motion', '"full"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    actSync(() => h.current.close());
    assert.deepStrictEqual(state(h), [true, true, true]);
  });

  test('closing returns focus to a visible trigger when focus was inside', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    const inside = new FakeElement();
    const panel = new FakeElement();
    panel.children.push(inside);
    fakeDocument.panels.set(h.current.panelId, panel);
    fakeDocument.activeElement = inside;
    const hidden = new FakeElement();
    const visible = new FakeElement();
    visible.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      hidden,
      visible
    ]);
    await actAsync(async () => h.current.close());
    assert.deepStrictEqual(hidden.focused, []);
    assert.deepStrictEqual(visible.focused, [{ preventScroll: true }]);
  });

  test('focus falls back to the trigger when it dropped to the body', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    const inside = new FakeElement();
    const panel = new FakeElement();
    panel.children.push(inside);
    fakeDocument.panels.set(h.current.panelId, panel);
    fakeDocument.activeElement = inside;
    const trigger = new FakeElement();
    trigger.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      trigger
    ]);
    await actAsync(async () => {
      h.current.close();
      fakeDocument.activeElement = fakeDocument.body;
    });
    assert.deepStrictEqual(trigger.focused, [{ preventScroll: true }]);
  });

  test('focus is left alone when the user moved it elsewhere', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    const inside = new FakeElement();
    const panel = new FakeElement();
    panel.children.push(inside);
    fakeDocument.panels.set(h.current.panelId, panel);
    fakeDocument.activeElement = inside;
    const trigger = new FakeElement();
    trigger.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      trigger
    ]);
    await actAsync(async () => {
      h.current.close();
      fakeDocument.activeElement = new FakeElement();
    });
    assert.deepStrictEqual(trigger.focused, []);
  });

  test('focus is not moved when it was outside the panel', async () => {
    localStorage.setItem('cv_reduced_motion', '"reduce"');
    const { h } = mount();
    actSync(() => h.current.toggle());
    fakeDocument.panels.set(h.current.panelId, new FakeElement());
    fakeDocument.activeElement = fakeDocument.body;
    const trigger = new FakeElement();
    trigger.rect = { left: 0, top: 0, width: 10, height: 10 };
    fakeDocument.selectors.set(`button[aria-controls="${h.current.panelId}"]`, [
      trigger
    ]);
    await actAsync(async () => h.current.close());
    assert.deepStrictEqual(trigger.focused, []);
  });
});

describe('usePanelCloseMotion', () => {
  const TIMING = { duration: 180, easing: 'ease-out' };
  const mount = () => {
    const panel = new FakeElement();
    const h = track(
      renderHook(
        (p: { open: boolean; closing: boolean }) =>
          usePanelCloseMotion(p.open, p.closing),
        { open: true, closing: false }
      )
    );
    (h.current as { current: unknown }).current = panel;
    return { h, panel };
  };
  const heightOf = (panel: FakeElement, height: number) => {
    panel.rect = { left: 0, top: 0, width: 100, height };
  };

  test('eases the panel height from its closing height to the new one', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(panel.animations, [
      {
        keyframes: [
          { height: '200px', overflow: 'clip' },
          { height: '80px', overflow: 'clip' }
        ],
        options: TIMING,
        cancelled: false
      }
    ]);
  });

  test('fades the database search when it is visible', () => {
    const { h, panel } = mount();
    const search = new FakeElement();
    search.rect = { left: 0, top: 0, width: 10, height: 10 };
    panel.nested.set('.editorDbSearch', search);
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(search.animations, [
      {
        keyframes: [{ opacity: 0 }, { opacity: 1 }],
        options: TIMING,
        cancelled: false
      }
    ]);
    assert.equal(panel.animations.length, 1);
  });

  test('a hidden search is not animated', () => {
    const { h, panel } = mount();
    const search = new FakeElement();
    panel.nested.set('.editorDbSearch', search);
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(search.animations, []);
  });

  test('a height change below one pixel is not animated', () => {
    const { h, panel } = mount();
    heightOf(panel, 100);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 100.5);
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(panel.animations, []);
  });

  test('a close that was never started from open does not animate', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: false });
    h.rerender({ open: false, closing: false });
    assert.deepStrictEqual(panel.animations, []);
  });

  test('the remembered height is consumed by a single close', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    h.rerender({ open: false, closing: true });
    assert.equal(panel.animations.length, 1);
    h.rerender({ open: true, closing: false });
    h.rerender({ open: false, closing: false });
    assert.equal(panel.animations.length, 1);
  });

  test('running animations are cancelled when the state changes again', () => {
    const { h, panel } = mount();
    const search = new FakeElement();
    search.rect = { left: 0, top: 0, width: 10, height: 10 };
    panel.nested.set('.editorDbSearch', search);
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    h.rerender({ open: true, closing: false });
    assert.equal(panel.animations[0]!.cancelled, true);
    assert.equal(search.animations[0]!.cancelled, true);
  });

  test('unmounting cancels running animations', () => {
    const { h, panel } = mount();
    heightOf(panel, 200);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 80);
    h.rerender({ open: false, closing: false });
    h.unmount();
    assert.equal(panel.animations[0]!.cancelled, true);
  });

  test('a change of exactly one pixel is animated', () => {
    const { h, panel } = mount();
    heightOf(panel, 100);
    h.rerender({ open: true, closing: true });
    heightOf(panel, 101);
    h.rerender({ open: false, closing: false });
    assert.equal(panel.animations.length, 1);
  });

  test('a panel that starts closed does not animate', () => {
    const panel = new FakeElement();
    heightOf(panel, 200);
    const h = track(
      renderHook(
        (closing: boolean) => usePanelCloseMotion(false, closing),
        false as boolean
      )
    );
    (h.current as { current: unknown }).current = panel;
    h.rerender(true);
    assert.deepStrictEqual(panel.animations, []);
  });

  test('without an attached panel nothing happens', () => {
    const h = track(
      renderHook(
        (p: { open: boolean; closing: boolean }) =>
          usePanelCloseMotion(p.open, p.closing),
        { open: true, closing: true }
      )
    );
    h.rerender({ open: false, closing: false });
    assert.equal(h.current.current, null);
  });
});
