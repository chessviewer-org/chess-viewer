import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { duringHydration, isHydrating } from '@/lib/platform/hydration';
import {
  suppressTransitionsUntilPainted,
  withViewTransition
} from '@/lib/platform/viewTransition';

import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

afterEach(restoreStubs);

describe('first render', () => {
  test('hydration is marked only while it runs, also when it fails', () => {
    const seen = [isHydrating()];
    duringHydration(() => seen.push(isHydrating()));
    seen.push(isHydrating());
    assert.throws(() =>
      duringHydration(() => {
        throw new Error('broken');
      })
    );
    seen.push(isHydrating());
    assert.deepEqual(seen, [false, true, false, false]);
  });

  test('transitions stay off for two frames', () => {
    const frames: Array<() => void> = [];
    stubGlobal('requestAnimationFrame', (frame: () => void) =>
      frames.push(frame)
    );
    const instant = () =>
      document.documentElement.classList.contains('instant');
    suppressTransitionsUntilPainted();
    assert.equal(instant(), true);
    frames.shift()!();
    assert.equal(instant(), true);
    frames.shift()!();
    assert.equal(instant(), false);
    assert.equal(frames.length, 0);
  });

  test('an update runs once, inside a transition when there is one', () => {
    const steps: string[] = [];
    withViewTransition(() => steps.push('plain'));
    stubProperty(document, 'startViewTransition', (run: () => void) => {
      steps.push('start');
      run();
    });
    withViewTransition(() => steps.push('update'));
    assert.deepEqual(steps, ['plain', 'start', 'update']);
  });
});
