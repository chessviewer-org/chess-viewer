import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { dropdownPlacement } from '@/lib/platform/dropdownPlacement';
import { withObjectStore } from '@/lib/platform/objectStore';
import { pageModule } from '@/lib/platform/pageModule';
import { pageSwipe } from '@/lib/platform/pageSwipe';
import { getSessionId } from '@/lib/platform/protectedFunctions';
import { zipFiles } from '@/lib/platform/zipFiles';
import {
  applyReducedMotion,
  type ReducedMotionPreference,
  resolveReducedMotion
} from '@/lib/preferences/reducedMotion';
import { safeJSONParse } from '@/lib/utils/json';
import {
  ANALYSIS_RESUME_PREFIX,
  SNAPSHOT_KEY,
  stateFingerprint
} from '@/lib/utils/stateFingerprint';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

afterEach(restoreStubs);

describe('platform edges', () => {
  test('a list opens below when both sides are equally short', () => {
    assert.deepEqual(dropdownPlacement({ top: 58, bottom: 50 }, 90, 108), {
      side: 'below',
      available: 50,
      maxHeight: 50
    });
  });

  test('a page is loaded only after its module arrived', async () => {
    const page = pageModule(async () => ({ default: () => null }));
    assert.equal(page.isLoaded(), false);
    await page.load();
    assert.equal(page.isLoaded(), true);
  });

  test('the session id is kept for the next visit', () => {
    stubGlobal('localStorage', memoryStorage());
    const id = getSessionId();
    assert.match(id, /^[0-9a-f-]{36}$/);
    assert.equal(localStorage.getItem('cv_session_id'), id);
    localStorage.clear();
    assert.equal(getSessionId(), id);
  });

  test('a zip that cannot be written is reported', async () => {
    await assert.rejects(
      zipFiles([{ path: 'x'.repeat(65_536), blob: new Blob(['a']) }]),
      { message: 'filename too long' }
    );
  });

  test('every database connection is closed after its work', async (t) => {
    installFakeIndexedDb();
    const opened = indexedDB.open('probe', 1);
    await new Promise<unknown>((resolve) => (opened.onsuccess = resolve));
    let closed = 0;
    t.mock.method(
      Object.getPrototypeOf(opened.result) as IDBDatabase,
      'close',
      () => closed++
    );
    const run = (fail: boolean) =>
      withObjectStore('edge', 'values', 'readwrite', (store) => {
        if (fail) throw new Error('broken');
        return store.put({ id: 'a' });
      });
    await run(false);
    await assert.rejects(run(true), { message: 'broken' });
    assert.equal(closed, 2);
  });

  test('the page forgets a motion choice that follows the system', () => {
    const attributes = new Map<string, string>();
    stubGlobal('document', {
      documentElement: {
        setAttribute: (name: string, value: string) =>
          attributes.set(name, value),
        removeAttribute: (name: string) => attributes.delete(name)
      }
    });
    const after = (choice: ReducedMotionPreference) => {
      applyReducedMotion(choice);
      return [...attributes];
    };
    assert.deepEqual(after('reduce'), [['data-reduced-motion', 'reduce']]);
    assert.deepEqual(after('full'), [['data-reduced-motion', 'full']]);
    assert.deepEqual(after('system'), []);
  });

  test('a swipe needs forty pixels and must be flatter than steep', () => {
    const swipe = (x: number, y = 0) =>
      pageSwipe({ x: 100, y: 100 }, { x: 100 + x, y: 100 + y });
    assert.deepEqual(
      [-40, -39, 0, 39, 40].map((x) => swipe(x)),
      [1, 0, 0, 0, -1]
    );
    assert.deepEqual(
      [swipe(50, 49), swipe(50, 50), swipe(-50, -50), swipe(-50, 49)],
      [-1, 0, 0, 1]
    );
  });

  test('motion is not reduced when the browser cannot tell', () => {
    stubGlobal('window', {});
    assert.equal(resolveReducedMotion('system'), false);
  });

  test('text that is missing or empty gives the fallback', () => {
    for (const text of [null, undefined, '', '{', 'null'])
      assert.equal(safeJSONParse(text, 'none'), 'none');
    assert.equal(safeJSONParse('0', 'none'), 0);
  });
});

describe('fingerprint of the saved state', () => {
  const reference = (entries: string[]) => {
    let hash = 5381n;
    const step = (code: number) => {
      hash = ((hash * 33n) & 0xffffffffn) ^ BigInt(code);
    };
    for (const entry of entries) {
      for (let index = 0; index < entry.length; index++)
        step(entry.charCodeAt(index));
      step(0);
    }
    return hash.toString(36);
  };

  test('covers both storages in order and skips its own keys', () => {
    stubGlobal('localStorage', memoryStorage());
    stubGlobal('sessionStorage', memoryStorage());
    assert.equal(stateFingerprint(), reference([]));
    localStorage.setItem('b', '2');
    localStorage.setItem('a', 'ş');
    sessionStorage.setItem('c', '3');
    sessionStorage.setItem(SNAPSHOT_KEY, 'x');
    sessionStorage.setItem(`${ANALYSIS_RESUME_PREFIX}1`, 'x');
    assert.equal(
      stateFingerprint(),
      reference(['l:a\u0000ş', 'l:b\u00002', 's:c\u00003'])
    );
  });
});
