import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import { actSync } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';

import { eventAt, FakeElement, rect } from './engineSessionSetup';
import { inContainer, LOCATION, mountPreview, setup } from './previewSetup';

function shown(
  t: TestContext,
  patch: Parameters<typeof setup>[1],
  origin: 'pointer' | 'focus' = 'focus',
  hovered: unknown = null
) {
  const scene = setup(t, patch);
  const hook = mountPreview(inContainer(hovered));
  actSync(() => hook.current.show(LOCATION, scene.element, origin));
  return { ...scene, hook };
}

describe('the room for a move preview', () => {
  test('a sharp screen still shows at most 224 pixels', (t) => {
    const { hook } = shown(t, { ratio: 8 });
    assert.equal(hook.current.placement?.size, 224);
    hook.unmount();
  });

  test('one pixel is the least that can be shown', (t) => {
    const { hook } = shown(t, { ratio: 8, panel: rect(0, 0, 13, 900) });
    assert.equal(hook.current.placement?.size, 1);
    hook.unmount();
  });

  test('a panel narrower than eight pixels shows nothing', (t) => {
    const { hook } = shown(t, { panel: rect(0, 0, 19, 900) });
    assert.equal(hook.current.placement, null);
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('without a panel the window is the limit', (t) => {
    const right = shown(t, {
      panel: null,
      innerWidth: 300,
      move: rect(290, 80)
    });
    assert.deepEqual(right.hook.current.placement, {
      size: 224,
      left: 70,
      top: 106
    });
    right.hook.unmount();
    const left = shown(t, { panel: null, move: rect(-20, 80) });
    assert.equal(left.hook.current.placement?.left, 6);
    left.hook.unmount();
    const narrow = shown(t, { panel: null, innerWidth: 100 });
    assert.equal(narrow.hook.current.placement?.size, 88);
    narrow.hook.unmount();
  });

  test('128 pixels are enough, one less scrolls the page', (t) => {
    const enough = shown(t, { innerHeight: 240, scrollHeight: 1000 });
    assert.deepEqual(enough.scrolls, []);
    assert.equal(enough.hook.current.placement?.size, 128);
    enough.hook.unmount();
    const short = shown(t, { innerHeight: 239, scrollHeight: 1000 });
    assert.deepEqual(short.scrolls, [[0, 1]]);
    short.hook.unmount();
  });

  test('a page that is scrolled to its end does not move', (t) => {
    const cases: Array<[number, unknown[][]]> = [
      [799, []],
      [798, [[0, 2]]]
    ];
    for (const [scrollY, expected] of cases) {
      const { hook, scrolls } = shown(t, {
        innerHeight: 200,
        scrollHeight: 1000,
        scrollY
      });
      assert.deepEqual(scrolls, expected);
      hook.unmount();
    }
  });

  test('the page moves once, until the pointer moves again', (t) => {
    const hovered = new FakeElement();
    const s = shown(
      t,
      { innerHeight: 200, scrollHeight: 1000 },
      'pointer',
      hovered
    );
    s.flushFrame();
    s.flushFrame();
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(s.scrolls.length, 1);
    const over = Object.assign(new FakeElement(), { closest: () => hovered });
    actSync(() => win.dispatchEvent(eventAt('pointermove', over)));
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(s.scrolls.length, 2);
    s.hook.unmount();
  });

  test('another move may move the page again', (t) => {
    const s = shown(t, { innerHeight: 200, scrollHeight: 1000 });
    s.flushFrame();
    s.flushFrame();
    actSync(() =>
      s.hook.current.show({ solutionId: 1, moveIndex: 0 }, s.element, 'focus')
    );
    assert.equal(s.scrolls.length, 2);
    s.hook.unmount();
  });
});
