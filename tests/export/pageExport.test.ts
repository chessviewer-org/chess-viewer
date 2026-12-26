import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';

import { logger } from '@/lib/platform/logger';
import {
  cancelExport,
  resetExportState
} from '@/modules/export/delivery/exportState';
import type { ExportState } from '@/views/advancedFen/types';
import { collectBatchEntries } from '@/views/advancedFen/utils/batchExport';
import { useBatchExport } from '@/views/export/hooks/useBatchExport';

import { waitFor } from '@tests/support/appHarness';
import { encodeWith, rasterConfig } from '@tests/support/canvasEncoder';
import { renderHook } from '@tests/support/dom';
import { downloads } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';
import { LoadedImage } from '@tests/support/loadedImage';

const REASON =
  'Canvas.toBlob returned null - browser may not support this feature';
const SIZE = { boardSize: 4, exportQuality: 1 };
const FILE = new Blob([Buffer.from('ffd8ffd9', 'hex')]);
const names = () => downloads.map(({ name }) => name);

let logged: unknown[][] = [];

beforeEach((t) => {
  logged = [];
  downloads.length = 0;
  resetExportState();
  stubGlobal('Image', LoadedImage);
  encodeWith((done) => done(FILE));
  (t as TestContext).mock.method(logger, 'error', (...line: unknown[]) =>
    logged.push(line)
  );
});
afterEach(restoreStubs);

function mount(showMarks = false) {
  const calls: string[] = [];
  const note = (type: string) => (text: string) =>
    calls.push(`${type}:${text}`);
  const h = renderHook(() =>
    useBatchExport({
      fen: rasterConfig.fen,
      pieceStyle: 'cburnett',
      showCoords: false,
      showThinFrame: false,
      lightSquare: '#ffffff',
      darkSquare: '#000000',
      flipped: false,
      marks: {
        shapes: [{ from: [6, 4], to: [4, 4], brush: 'green' }],
        highlights: []
      },
      showMarks,
      notify: {
        error: note('error'),
        info: note('info'),
        warning: note('warning')
      }
    })
  );
  return { run: h.current, calls };
}

describe('exporting from the export page', () => {
  test('downloads each format under its own name, again and again', async () => {
    const { run, calls } = mount();
    await run(['jpeg', 'png'], ['one', ''], SIZE);
    await run(['png'], ['two'], SIZE);
    assert.deepEqual(names(), ['one.jpg', 'chessboard.png', 'two.png']);
    assert.deepEqual(calls, []);
  });

  for (const [showMarks, arrows] of [
    [true, 1],
    [false, 0]
  ] as const)
    test(`draws ${arrows} arrows when marks are ${showMarks ? 'on' : 'off'}`, async () => {
      let drawn: unknown[][] = [];
      encodeWith(function (this: unknown, done) {
        drawn = [...(this as { calls: unknown[][] }).calls];
        done(FILE);
      });
      await mount(showMarks).run(['png'], ['one'], SIZE);
      assert.deepEqual(names(), ['one.png']);
      assert.equal(drawn.filter(([name]) => name === 'fill').length, arrows);
    });

  test('a second click while it is busy does nothing', async () => {
    let finish!: () => void;
    encodeWith((done) => (finish = () => done(FILE)));
    const { run } = mount();
    const first = run(['jpeg'], ['one'], SIZE);
    await waitFor(() => finish !== undefined, 'the drawing');
    await run(['png'], ['two'], SIZE);
    finish();
    await first;
    assert.deepEqual(names(), ['one.jpg']);
  });

  test('an earlier cancel does not stop the next export', async () => {
    cancelExport();
    const { run, calls } = mount();
    await run(['jpeg'], ['one'], SIZE);
    assert.deepEqual(names(), ['one.jpg']);
    assert.deepEqual(calls, []);
  });

  test('a cancelled export downloads nothing and says so', async () => {
    encodeWith((done) => {
      cancelExport();
      done(FILE);
    });
    const { run, calls } = mount();
    await run(['jpeg', 'png'], ['one', 'one'], SIZE);
    assert.deepEqual(names(), []);
    assert.deepEqual(calls, ['info:Export cancelled']);
    assert.deepEqual(logged, []);
  });

  test('a format that fails is named beside the one that worked', async () => {
    encodeWith((done, type) => done(type === 'image/jpeg' ? null : FILE));
    const { run, calls } = mount();
    await run(['jpeg', 'png'], ['one', 'one'], SIZE);
    assert.deepEqual(names(), ['one.png']);
    assert.deepEqual(calls, [`warning:PNG downloaded. JPEG failed: ${REASON}`]);
    assert.deepEqual(logged, [['JPEG export failed:', REASON]]);
  });

  test('a download the browser refuses is an error', async (t) => {
    t.mock.method(URL, 'createObjectURL', () => {
      throw new Error('refused');
    });
    const { run, calls } = mount();
    await run(['jpeg'], ['one'], SIZE);
    assert.deepEqual(calls, ['error:Export failed: refused']);
    assert.equal(logged[0]?.[0], 'Export failed:');
  });

  for (const [packaging, asked, files] of [
    [{ zip: false }, 0, ['one.jpg']],
    [{ zip: true }, 0, ['chessboard-export.zip']],
    [{ zip: true, folder: 'mine' }, 0, ['mine.zip']],
    [{ zip: false, folder: 'mine' }, 1, []]
  ] as const)
    test(`${JSON.stringify(packaging)} asks for a folder ${asked} times`, async () => {
      const written: string[] = [];
      let questions = 0;
      stubProperty(window, 'showDirectoryPicker', async () => {
        questions++;
        const directory = (path: string): object => ({
          getDirectoryHandle: async (name: string) =>
            directory(`${path}${name}/`),
          getFileHandle: async (name: string) => ({
            createWritable: async () => ({
              write: async () => void written.push(path + name),
              close: async () => {}
            })
          })
        });
        return directory('');
      });
      const { run, calls } = mount();
      await run(['jpeg'], ['one'], SIZE, packaging);
      assert.equal(questions, asked);
      assert.deepEqual(names(), files);
      assert.deepEqual(written, asked ? ['mine/one.jpg'] : []);
      assert.deepEqual(calls, []);
    });

  test('closing the folder window cancels the export', async () => {
    stubProperty(window, 'showDirectoryPicker', () =>
      Promise.reject(new DOMException('closed', 'AbortError'))
    );
    const { run, calls } = mount();
    await run(['jpeg'], ['one'], SIZE, { zip: false, folder: 'mine' });
    assert.deepEqual(calls, ['info:Export cancelled']);
    assert.deepEqual(names(), []);
  });
});

describe('collecting a batch', () => {
  const FENS = [rasterConfig.fen, '8/8/8/8/8/8/8/KQ5k w - - 0 1'];

  async function collect(isChained: boolean) {
    const shown: ExportState[] = [];
    const result = await collectBatchEntries({
      fens: FENS,
      validFens: FENS,
      positionSettings: { [FENS[1]!]: { selectedFormats: ['png'] } },
      initial: {},
      isChained,
      formats: ['jpeg', 'png'],
      exportConfig: { ...rasterConfig, pieceStyle: 'cburnett' } as never,
      parsedNames: ['a', 'b'],
      onProgress: (state) => shown.push(state)
    });
    return {
      paths: result.entries.map(({ path }) => path),
      saved: result.saved,
      failed: result.failed,
      shown
    };
  }

  test('each position keeps its own formats', async () => {
    const { paths, saved, failed } = await collect(false);
    assert.deepEqual(paths, ['a/a.jpg', 'a/a.png', 'b/b.png']);
    assert.deepEqual(saved, ['a.jpg', 'a.png', 'b.png']);
    assert.deepEqual(failed, []);
  });

  test('linked positions all use the shown formats', async () => {
    const { paths } = await collect(true);
    assert.deepEqual(paths, ['a/a.jpg', 'a/a.png', 'b/b.jpg', 'b/b.png']);
  });

  test('progress grows evenly from the first file to the last', async () => {
    const { shown } = await collect(false);
    const ends = shown.filter(
      ({ status, currentFormat }, index) =>
        shown[index + 1]?.status !== status ||
        shown[index + 1]?.currentFormat !== currentFormat
    );
    assert.deepEqual(
      ends.map((state) => ({ ...state, progress: Math.round(state.progress) })),
      [
        { currentFormat: 'jpeg', progress: 28, status: '1/2' },
        { currentFormat: 'png', progress: 62, status: '1/2' },
        { currentFormat: 'png', progress: 95, status: '2/2' }
      ].map((state) => ({ isExporting: true, ...state }))
    );
    assert.ok(
      shown.every(
        ({ progress }, index) =>
          index === 0 || progress >= shown[index - 1]!.progress
      )
    );
    assert.ok(shown[0]!.progress < 34);
  });

  test('a cancelled batch stops before the next file', async () => {
    let drawn = 0;
    encodeWith((done) => {
      drawn++;
      cancelExport();
      done(FILE);
    });
    await assert.rejects(collect(false), /^Error: Export cancelled$/);
    assert.equal(drawn, 1);
  });
});
