import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { usePopoverCoords } from '@/ui/DatePicker/hooks/usePopoverCoords';

import { actSync, renderHook } from '@tests/support/dom';
import { FakeElement, fakeWindow, refTo } from '@tests/support/uiStateEnv';

import './uiSetup';

describe('usePopoverCoords', () => {
  function setup(align: 'left' | 'right' = 'left') {
    const trigger = new FakeElement('button');
    const popover = new FakeElement('div');
    popover.offsetWidth = 200;
    popover.offsetHeight = 100;
    trigger.rect = {
      left: 100,
      right: 150,
      top: 20,
      bottom: 50,
      width: 50,
      height: 30
    };
    const triggerRef = refTo<HTMLElement>(trigger);
    const popoverRef = refTo<HTMLElement>(popover);
    const h = renderHook(
      (p: { isOpen: boolean; align: 'left' | 'right' }) =>
        usePopoverCoords(p.isOpen, p.align, triggerRef, popoverRef),
      { isOpen: true, align }
    );
    return { trigger, popover, h };
  }

  test('places a left aligned popover under the trigger', () => {
    const { h } = setup();
    assert.deepStrictEqual(h.current, { top: 58, left: 100 });
  });

  test('aligns the popover right edge with the trigger', () => {
    const { trigger, h } = setup('right');
    assert.deepStrictEqual(h.current, { top: 58, left: 8 });
    trigger.rect = { ...trigger.rect, right: 600 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 400 });
  });

  test('keeps the popover inside the right edge of the viewport', () => {
    const { trigger, h } = setup();
    trigger.rect = { ...trigger.rect, left: 900 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 816 });
  });

  test('keeps the popover inside the left edge of the viewport', () => {
    const { trigger, h } = setup();
    trigger.rect = { ...trigger.rect, left: -50 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 8 });
  });

  test('lifts the popover above the bottom edge of the viewport', () => {
    const { trigger, h } = setup();
    trigger.rect = { ...trigger.rect, bottom: 700 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 660, left: 100 });
  });

  test('never pushes the popover above the top margin', () => {
    const { popover, h } = setup();
    popover.offsetHeight = 800;
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 8, left: 100 });
  });

  test('recomputes on resize and on scroll of any ancestor', () => {
    const { trigger, h } = setup();
    fakeWindow.innerWidth = 250;
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 42 });
    trigger.rect = { ...trigger.rect, bottom: 80 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('scroll'));
    });
    assert.deepStrictEqual(h.current, { top: 88, left: 42 });
  });

  test('clears the coordinates when closed and measures again when reopened', () => {
    const { h } = setup();
    h.rerender({ isOpen: false, align: 'left' });
    assert.equal(h.current, null);
    h.rerender({ isOpen: true, align: 'left' });
    assert.deepStrictEqual(h.current, { top: 58, left: 100 });
  });

  test('re-measures when the alignment changes', () => {
    const { h } = setup();
    h.rerender({ isOpen: true, align: 'right' });
    assert.deepStrictEqual(h.current, { top: 58, left: 8 });
  });

  test('stays unpositioned while the refs are empty', () => {
    const emptyRef = refTo(null);
    const h = renderHook(() =>
      usePopoverCoords(true, 'left', emptyRef, emptyRef)
    );
    assert.equal(h.current, null);
  });

  test('registers resize and capturing scroll listeners and removes them on unmount', () => {
    const { h } = setup();
    assert.deepStrictEqual(fakeWindow.activeListeners(), [
      'resize',
      'scroll:capture'
    ]);
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});
