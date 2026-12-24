import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { actSync } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';

import { eventAt, FakeElement, rect } from './engineSessionSetup';
import {
  awayFromMoves,
  inContainer,
  LOCATION,
  mountPreview,
  setup,
  solutions
} from './previewSetup';

describe('useMovePreview', () => {
  test('shows nothing until a move is hovered', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    assert.equal(s.listeners(), 0);
    hook.unmount();
  });

  test('places the preview below the row, aligned with the hovered move', (t) => {
    const s = setup(t);
    const lines = solutions();
    const hook = mountPreview(inContainer(null), lines);
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.hoveredMove, lines[0]?.moves[1]);
    assert.deepEqual(hook.current.placement, { size: 224, left: 50, top: 106 });
    hook.unmount();
  });

  test('finds moves inside variations', (t) => {
    const s = setup(t);
    const lines = solutions();
    const hook = mountPreview(inContainer(null), lines);
    actSync(() =>
      hook.current.show(
        { solutionId: 1, variationId: 7, moveIndex: 0 },
        s.element,
        'focus'
      )
    );
    assert.equal(hook.current.hoveredMove, lines[0]?.variations[0]?.moves[0]);
    hook.unmount();
  });

  test('keeps the preview inside the analysis panel horizontally', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    s.scene.move = rect(300, 80);
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.placement?.left, 170);
    s.scene.move = rect(-20, 80);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement?.left, 6);
    hook.unmount();
  });

  test('shrinks to the panel width in whole 8 px steps', (t) => {
    const s = setup(t, { panel: rect(0, 0, 105, 900) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, { size: 88, left: 11, top: 106 });
    hook.unmount();
  });

  test('measures the width between both sides of a panel that is not at the edge', (t) => {
    const s = setup(t, { panel: rect(200, 0, 105, 900), move: rect(250, 80) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, { size: 88, left: 211, top: 106 });
    hook.unmount();
  });

  test('rounds placement to device pixels', (t) => {
    const s = setup(t, { ratio: 2, row: rect(0, 80.3, 400, 20) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, {
      size: 224,
      left: 50,
      top: 106.5
    });
    hook.unmount();
  });

  test('hides when there is no room left below the row', (t) => {
    const s = setup(t, { innerHeight: 112, scrollHeight: 112 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('scrolls the page for more room and places the preview after two frames', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(s.scrolls, [[0, 40]]);
    assert.equal(hook.current.placement, null);
    s.flushFrame();
    assert.equal(hook.current.placement, null);
    s.flushFrame();
    assert.deepEqual(hook.current.placement, { size: 88, left: 50, top: 106 });
    assert.deepEqual(s.scrolls, [[0, 40]]);
    hook.unmount();
  });

  test('a preview hidden while the page scrolls does not come back', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => hook.current.hide());
    s.flushFrame();
    s.flushFrame();
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('limits the automatic scroll to the remaining page height', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 215 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(s.scrolls, [[0, 15]]);
    hook.unmount();
  });

  test('a pointer preview is dismissed when the pointer leaves the moves', (t) => {
    const s = setup(t);
    const hovered = new FakeElement();
    const hook = mountPreview(inContainer(hovered));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    const over = Object.assign(new FakeElement(), {
      closest: (selector: string) => {
        if (selector !== '[data-preview-move]') throw new Error(selector);
        return hovered;
      }
    });
    actSync(() => win.dispatchEvent(eventAt('pointermove', over)));
    assert.notEqual(hook.current.hoveredMove, undefined);
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('a pointer over a move outside the history container dismisses the preview', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(new FakeElement()));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    const foreign = Object.assign(new FakeElement(), {
      closest: () => new FakeElement()
    });
    actSync(() => win.dispatchEvent(eventAt('pointermove', foreign)));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a pointer moving over a non-element target dismisses the preview', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', win)));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('pointer movement is ignored while the page scrolls to make room', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.notEqual(hook.current.hoveredMove, undefined);
    s.flushFrame();
    s.flushFrame();
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a keyboard-focus preview ignores pointer movement', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.notEqual(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a pointer preview listens for pointer movement until it is hidden', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    assert.equal(s.listeners(), 3);
    actSync(() => hook.current.hide());
    assert.equal(s.listeners(), 0);
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    hook.unmount();
    assert.equal(s.listeners(), 0);
  });

  test('hide clears the preview and removes the placement listeners', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => hook.current.hide());
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement, null);
    assert.equal(s.listeners(), 0);
    hook.unmount();
  });

  test('re-places on scroll and resize and removes both listeners on unmount', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    s.scene.row = rect(0, 180, 400, 20);
    actSync(() => win.dispatchEvent(new Event('scroll')));
    assert.equal(hook.current.placement?.top, 206);
    s.scene.row = rect(0, 280, 400, 20);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement?.top, 306);
    hook.unmount();
    assert.equal(s.listeners(), 0);
  });

  test('stays shown when the solutions refresh but the hovered move still exists', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    const refreshed = solutions();
    hook.rerender({ active: true, lines: refreshed });
    assert.equal(hook.current.hoveredMove, refreshed[0]?.moves[1]);
    assert.deepEqual(hook.current.placement, { size: 224, left: 50, top: 106 });
    hook.unmount();
  });

  test('hides when the hovered move disappears from the solutions', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    hook.rerender({ active: true, lines: [] });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('hides when the anchor element left the document', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    s.scene.connected = false;
    hook.rerender({ active: true, lines: solutions() });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('hides when analysis becomes inactive', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    hook.rerender({ active: false, lines: solutions() });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });
});
