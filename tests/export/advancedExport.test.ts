import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';

import { logger } from '@/lib/platform/logger';
import { useFenExport } from '@/views/advancedFen/hooks/useFenExport';

import { settle, waitFor } from '@tests/support/appHarness';
import { encodeWith, rasterConfig } from '@tests/support/canvasEncoder';
import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { downloads } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal } from '@tests/support/globals';
import { LoadedImage } from '@tests/support/loadedImage';

const config = { ...rasterConfig, pieceStyle: 'cburnett' };

function mount(formats: Array<'jpeg' | 'png' | 'svg'>, exportConfig: object) {
  const calls: string[] = [];
  const note = (type: string) => (text: string) =>
    calls.push(`${type}:${text}`);
  const { fen } = rasterConfig;
  const h = renderHook(() =>
    useFenExport({
      notifier: {
        info: note('info'),
        error: note('error'),
        warning: note('warning')
      } as never,
      fens: [fen],
      validFens: [fen],
      positionSettings: {},
      initial: {},
      isChained: false,
      formats,
      exportConfig: exportConfig as never,
      parsedNames: ['a'],
      activeFileName: 'a'
    })
  );
  return { h, calls };
}

describe('while a diagram is being drawn', () => {
  let finishDrawing: Array<() => void> = [];
  const drawing = (count: number) =>
    waitFor(() => finishDrawing.length === count, `drawing ${count}`);

  beforeEach(() => {
    finishDrawing = [];
    downloads.length = 0;
    stubGlobal('Image', LoadedImage);
    encodeWith((done) =>
      finishDrawing.push(() => done(new Blob([Buffer.from('ffd8ffd9', 'hex')])))
    );
  });
  afterEach(restoreStubs);

  for (const kind of ['exportActive', 'exportBatch'] as const)
    test(`${kind}: a new export waits until the cancelled one has stopped`, async () => {
      const { h, calls } = mount(['jpeg', 'png'], config);
      let first!: Promise<void>;
      let second!: Promise<void>;
      actSync(() => void (first = h.current[kind]()));
      await drawing(1);
      actSync(() => h.current.cancel());
      assert.equal(h.current.exportState.isExporting, false);
      actSync(() => void (second = h.current[kind]()));
      await settle();
      assert.equal(finishDrawing.length, 1);
      assert.equal(h.current.exportState.status, 'Preparing');
      finishDrawing[0]!();
      await actAsync(() => first);
      assert.deepEqual(calls, ['info:Export cancelled']);
      assert.equal(h.current.exportState.isExporting, true);
      await drawing(2);
      finishDrawing[1]!();
      await drawing(3);
      assert.match(h.current.exportState.status, /^[12]\/[12]$/);
      finishDrawing[2]!();
      await actAsync(() => second);
      assert.deepEqual(
        downloads.map(({ name }) => name),
        kind === 'exportActive'
          ? ['a.jpg', 'a.png']
          : ['chess_batch_export.zip']
      );
      assert.equal(h.current.exportState.isExporting, false);
      assert.equal(h.current.exportState.progress, 100);
      assert.deepEqual(calls, ['info:Export cancelled']);
      h.unmount();
    });

  test('an export cancelled while it waits never starts', async () => {
    const { h, calls } = mount(['jpeg'], config);
    const runs: Array<Promise<void>> = [];
    actSync(() => void runs.push(h.current.exportActive()));
    await drawing(1);
    actSync(() => h.current.cancel());
    actSync(() => void runs.push(h.current.exportActive()));
    actSync(() => h.current.cancel());
    finishDrawing[0]!();
    await actAsync(async () => void (await Promise.all(runs)));
    assert.equal(finishDrawing.length, 1);
    assert.deepEqual(downloads, []);
    assert.deepEqual(calls, ['info:Export cancelled', 'info:Export cancelled']);
    assert.equal(h.current.exportState.isExporting, false);
    h.unmount();
  });

  test('shows the file it is drawing and how far it is', async () => {
    const { h, calls } = mount(['jpeg', 'png'], config);
    let run!: Promise<void>;
    actSync(() => h.current.pause());
    actSync(() => void (run = h.current.exportActive()));
    assert.deepEqual(h.current.exportState, {
      isExporting: true,
      progress: 0,
      currentFormat: 'jpeg',
      status: 'Preparing'
    });
    assert.equal(h.current.isPaused, false);
    for (const [index, shown] of [
      { currentFormat: 'jpeg', progress: 22.5, status: '1/2' },
      { currentFormat: 'png', progress: 72.5, status: '2/2' }
    ].entries()) {
      await drawing(index + 1);
      await settle();
      assert.deepEqual(h.current.exportState, { isExporting: true, ...shown });
      finishDrawing[index]!();
    }
    await actAsync(() => run);
    assert.deepEqual(h.current.exportState, {
      isExporting: false,
      progress: 100,
      currentFormat: 'png',
      status: '2/2'
    });
    assert.deepEqual(calls, []);
    h.unmount();
  });
});

describe('files that could not be made', () => {
  const REASON =
    'Canvas.toBlob returned null - browser may not support this feature';
  const broken = (...types: string[]) =>
    encodeWith((done, type) =>
      done(
        types.includes(type) ? null : new Blob([Buffer.from('ffd8ffd9', 'hex')])
      )
    );
  let logged: unknown[][] = [];

  beforeEach((t) => {
    logged = [];
    downloads.length = 0;
    stubGlobal('Image', LoadedImage);
    (t as TestContext).mock.method(logger, 'error', (...line: unknown[]) =>
      logged.push(line)
    );
  });
  afterEach(restoreStubs);

  const run = async (kind: 'exportActive' | 'exportBatch') => {
    const { h, calls } = mount(['jpeg', 'png'], config);
    await actAsync(() => h.current[kind]());
    assert.equal(h.current.exportState.isExporting, false);
    h.unmount();
    return { calls, files: downloads.map(({ name }) => name) };
  };

  test('are named beside the ones that were downloaded', async () => {
    broken('image/jpeg');
    assert.deepEqual(await run('exportActive'), {
      calls: [`warning:PNG downloaded. JPEG failed: ${REASON}`],
      files: ['a.png']
    });
    assert.deepEqual(logged, [['JPEG export failed:', REASON]]);
  });

  test('are counted in the message about the archive', async () => {
    broken('image/png');
    assert.deepEqual(await run('exportBatch'), {
      calls: [
        `warning:1 of 2 files saved to chess_batch_export.zip. a.png failed: ${REASON}`
      ],
      files: ['chess_batch_export.zip']
    });
    assert.deepEqual(logged, [['a.png export failed:', REASON]]);
  });

  test('leave no empty archive behind', async () => {
    broken('image/png', 'image/jpeg');
    assert.deepEqual(await run('exportBatch'), {
      calls: [`error:Export failed: ${REASON}`],
      files: []
    });
  });

  test('a download the browser refuses is an error', async (t) => {
    broken();
    t.mock.method(URL, 'createObjectURL', () => {
      throw new Error('refused');
    });
    assert.deepEqual(await run('exportBatch'), {
      calls: ['error:Export failed: refused'],
      files: []
    });
    assert.equal(logged[0]?.[0], 'Export failed');
  });

  for (const cancelled of [false, true])
    test(`the archive being packed is announced and ${cancelled ? 'can be cancelled' : 'saved'}`, async (t) => {
      broken();
      let packed!: () => void;
      const packing = new Promise<void>((resolve) => (packed = resolve));
      let reads = 0;
      const read = Blob.prototype.arrayBuffer;
      t.mock.method(Blob.prototype, 'arrayBuffer', async function (this: Blob) {
        if (++reads === 2) await packing;
        return read.call(this);
      });
      const { h, calls } = mount(['jpeg'], config);
      let run!: Promise<void>;
      actSync(() => void (run = h.current.exportBatch()));
      await waitFor(
        () => h.current.exportState.currentFormat === 'zip',
        'the archive'
      );
      assert.deepEqual(h.current.exportState, {
        isExporting: true,
        progress: 99,
        currentFormat: 'zip',
        status: 'Zipping...'
      });
      if (cancelled) actSync(() => h.current.cancel());
      packed();
      await actAsync(() => run);
      assert.equal(downloads.length, cancelled ? 0 : 1);
      assert.deepEqual(calls, cancelled ? ['info:Export cancelled'] : []);
      assert.equal(h.current.exportState.isExporting, false);
      h.unmount();
    });
});
