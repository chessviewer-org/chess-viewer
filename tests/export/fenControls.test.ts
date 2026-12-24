import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import {
  exportState,
  resetExportState
} from '@/modules/export/delivery/exportState';
import { useFenExport } from '@/views/advancedFen/hooks/useFenExport';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { START } from '@tests/support/pageFixtures';

describe('fen export controls', () => {
  afterEach(resetExportState);

  const mount = (formats: Array<'jpeg' | 'png' | 'svg'>) => {
    const calls: string[] = [];
    const notifier = {
      info: (m: string) => calls.push(`info:${m}`),
      error: (m: string) => calls.push(`error:${m}`),
      warning: (m: string) => calls.push(`warning:${m}`)
    };
    const h = renderHook(() =>
      useFenExport({
        notifier: notifier as never,
        fens: [START],
        validFens: [START],
        positionSettings: {},
        initial: {},
        isChained: false,
        formats,
        exportConfig: {} as never,
        parsedNames: ['a'],
        activeFileName: 'a'
      })
    );
    return { h, calls };
  };
  const idle = {
    isExporting: false,
    progress: 0,
    currentFormat: '',
    status: ''
  };

  test('starts idle and not paused', () => {
    const { h } = mount(['png']);
    assert.deepEqual(h.current.exportState, idle);
    assert.equal(h.current.isPaused, false);
    h.unmount();
  });

  test('pause and resume only toggle the paused flag', () => {
    const { h } = mount(['png']);
    actSync(() => h.current.pause());
    assert.equal(h.current.isPaused, true);
    assert.deepEqual(exportState, { cancelled: false, paused: true });
    assert.deepEqual(h.current.exportState, idle);
    actSync(() => h.current.resume());
    assert.equal(h.current.isPaused, false);
    assert.deepEqual(exportState, { cancelled: false, paused: false });
    h.unmount();
  });

  test('cancel stops reporting an export in progress', () => {
    const { h } = mount(['png']);
    actSync(() => h.current.pause());
    actSync(() => h.current.cancel());
    assert.deepEqual(exportState, { cancelled: true, paused: false });
    assert.deepEqual(h.current.exportState, idle);
    h.unmount();
  });

  test('exporting with no formats selected does nothing', async () => {
    const { h, calls } = mount([]);
    await actAsync(() => h.current.exportActive());
    await actAsync(() => h.current.exportBatch());
    assert.deepEqual(h.current.exportState, idle);
    assert.deepEqual(calls, []);
    h.unmount();
  });
});
