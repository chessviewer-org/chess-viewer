import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  COLOR_VISION_CHANGE_EVENT,
  COLOR_VISION_STORAGE_KEY
} from '@/lib/preferences/colorVision';
import {
  CONTRAST_CHANGE_EVENT,
  CONTRAST_STORAGE_KEY
} from '@/lib/preferences/contrastPreference';
import {
  useColorVision,
  useContrast
} from '@/modules/appearance/hooks/useVisualPreferences';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { settle } from '@tests/support/appHarness';
import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const root = () => document.documentElement;

for (const { name, hook, key, event, value, other, shown } of [
  {
    name: 'contrast',
    hook: useContrast,
    key: CONTRAST_STORAGE_KEY,
    event: CONTRAST_CHANGE_EVENT,
    value: 'high',
    other: 'normal',
    shown: () => root().getAttribute('data-contrast') === 'high'
  },
  {
    name: 'colour vision',
    hook: useColorVision,
    key: COLOR_VISION_STORAGE_KEY,
    event: COLOR_VISION_CHANGE_EVENT,
    value: 'tritanopia',
    other: 'none',
    shown: () => root().style.filter === 'url(#cv-cvd-tritanopia)'
  }
])
  describe(`the ${name} of the page`, () => {
    let cloud: string | null = null;
    const save = (next: string) =>
      localStorage.setItem(key, JSON.stringify(next));
    const announce = (type: string, changed?: string) =>
      actSync(() => {
        window.dispatchEvent(Object.assign(new Event(type), { key: changed }));
      });

    beforeEach(() => {
      cloud = null;
      localStorage.clear();
      root().style.removeProperty('filter');
      root().removeAttribute('data-contrast');
      const read = async () => (cloud === null ? null : { value: cloud });
      stubGlobal('requestIdleCallback', (run: () => void) => setTimeout(run));
      stubGlobal('cancelIdleCallback', clearTimeout);
      stubProperty(syncStorage, 'get', read);
    });
    afterEach(restoreStubs);

    test('starts from the saved choice', () => {
      save(value);
      const h = renderHook(hook);
      assert.equal(shown(), true);
      h.unmount();
    });

    test('follows changes here and in other tabs until it closes', () => {
      const h = renderHook(hook);
      assert.equal(shown(), false);
      save(value);
      announce('storage', 'something-else');
      assert.equal(shown(), false);
      announce('storage', key);
      assert.equal(shown(), true);
      save(other);
      announce(event);
      assert.equal(shown(), false);
      h.unmount();
      save(value);
      announce(event);
      announce('storage', key);
      assert.equal(shown(), false);
    });

    test('takes over the choice saved in the account', async () => {
      cloud = JSON.stringify(value);
      const h = renderHook(hook);
      assert.equal(shown(), false);
      await actAsync(() => settle());
      assert.equal(shown(), true);
      assert.equal(localStorage.getItem(key), JSON.stringify(value));
      h.unmount();
    });
  });
