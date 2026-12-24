import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { useHome } from '@/modules/editor/hooks/useHome';

import { settle } from '@tests/support/appHarness';
import { actAsync, actSync, renderHookWithin } from '@tests/support/dom';
import { visitPath } from '@tests/support/domEnvironment';

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';

describe('the editor page', () => {
  beforeEach(() => {
    localStorage.clear();
    visitPath('/');
  });
  const mount = async () => {
    const h = renderHookWithin(BoardAppearanceProvider, () =>
      useHome('standard')
    );
    await actAsync(() => settle());
    return h;
  };

  test('shows each message as what it is', async () => {
    const h = await mount();
    for (const type of ['error', 'warning', 'info'] as const) {
      actSync(() => h.current.handleNotification(`an ${type}`, type));
      assert.deepEqual(
        h.current.notifications.map((shown) => [shown.type, shown.message]),
        [[type, `an ${type}`]]
      );
    }
    h.unmount();
  });

  test('takes an edited position and turns the board both ways', async () => {
    const h = await mount();
    actSync(() => h.current.handleEditorFenChange(KINGS));
    assert.equal(h.current.fen, KINGS);
    actSync(() => h.current.handleFlip());
    assert.equal(h.current.flipped, true);
    actSync(() => h.current.handleFlip());
    assert.equal(h.current.flipped, false);
    h.unmount();
  });
});
