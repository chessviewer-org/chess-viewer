import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { after, afterEach, before, describe, test } from 'node:test';
import { boardOutlineWidth } from '@chessviewer-org/chess-viewer';

import { createUltraQualityCanvas } from '@/shared/utils/canvasRenderer';
import {
  exportFailureReason,
  runExportJobs,
  summariseExport
} from '@/shared/utils/exportJobs';
import { createRasterBlob } from '@/shared/utils/exportRaster';
import {
  cancelExport,
  checkCancellation,
  exportState,
  getExportInfo,
  pauseExport,
  resetExportState,
  resumeExport,
  validateExportConfig,
  waitWhilePaused
} from '@/shared/utils/exportState';
import {
  calculateRenderSurfaceSize,
  estimateFileSizes,
  formatFileSize,
  normalizeExportQuality
} from '@/shared/utils/imageOptimizer';
import {
  buildPieceVector,
  fetchPieceSvgText,
  namespacePieceIds
} from '@/shared/utils/pieceSvg';
import {
  ensurePieceResolution,
  intrinsicPxOf,
  resizePieceSvg,
  waitForPieceImage
} from '@/shared/utils/pieceUtils';
import {
  stripForbiddenNameChars,
  toSafeName
} from '@/shared/utils/safeFileName';
import {
  escapeXmlAttr,
  generateBoardSVG,
  getSVGBlob,
  SVG_BOARD_PX
} from '@/shared/utils/svgExporter';

import {
  captureConsole,
  deferred,
  restoreStubs,
  stubGlobal,
  stubProperty
} from './support/globals';
import { serve, type TestServer } from './support/server';

describe('export resolution', () => {
  const CM_PER_INCH = 2.54;

  const PRINT_DPI = 300;

  function calcBoardPixels(cm: number, quality: number): number {
    return Math.round((cm / CM_PER_INCH) * PRINT_DPI * quality);
  }

  const BOARD_SIZES = [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0];

  const QUALITIES = [1, 2, 3, 4];

  test('all supported sizes and quality presets keep exact print resolution', () => {
    for (const cm of BOARD_SIZES) {
      for (const quality of QUALITIES) {
        const surface = calculateRenderSurfaceSize(cm, true, quality);
        const context = `${cm}cm at ${quality}×`;
        assert.equal(
          surface.boardPixels,
          calcBoardPixels(cm, quality),
          context
        );
        assert.equal(surface.effectiveDPI, PRINT_DPI * quality, context);
        assert.equal(surface.canvasWidth, surface.canvasHeight, context);
        assert.equal(
          surface.scaleFactor,
          1,
          `${context}: browser canvas limit reduced quality`
        );
      }
    }
  });

  describe('coordinate border', () => {
    test('coords ON → border > 0 and canvas > boardPixels', () => {
      for (const cm of BOARD_SIZES) {
        for (const q of QUALITIES) {
          const s = calculateRenderSurfaceSize(cm, true, q);
          assert.ok(s.borderSize > 0, `${cm}cm ${q}×: no border`);
          assert.ok(
            s.canvasWidth > s.boardPixels,
            `${cm}cm ${q}×: canvas ${s.canvasWidth} <= board ${s.boardPixels}`
          );
        }
      }
    });

    test('coords OFF → border = 0 and canvas = board + outline on both sides', () => {
      for (const cm of BOARD_SIZES) {
        for (const q of QUALITIES) {
          const s = calculateRenderSurfaceSize(cm, false, q);
          const framed = s.boardPixels + s.outline * 2;
          assert.equal(s.borderSize, 0, `${cm}cm ${q}×: border not zero`);
          assert.equal(s.outline, boardOutlineWidth(s.boardPixels));
          assert.equal(
            s.canvasWidth,
            framed,
            `${cm}cm ${q}×: canvas ${s.canvasWidth} !== framed board ${framed}`
          );
          assert.equal(
            s.canvasHeight,
            framed,
            `${cm}cm ${q}×: canvas ${s.canvasHeight} !== framed board ${framed}`
          );
        }
      }
    });
  });

  describe('intrinsicPxOf converts every SVG unit', () => {
    const CASES: Array<[string, string, number]> = [
      ['px', '<svg width="512" height="512"/>', 512],
      ['mm', '<svg width="50mm" height="50mm" viewBox="0 0 50 50"/>', 189],
      ['cm', '<svg width="5cm" height="5cm" viewBox="0 0 100 100"/>', 189],
      ['pt', '<svg width="700pt" height="700pt" viewBox="0 0 933 933"/>', 933],
      ['viewBox only (no dims)', '<svg viewBox="0 0 45 45"/>', 0],
      ['max of w/h', '<svg width="200" height="300"/>', 300]
    ];

    for (const [label, svg, expected] of CASES) {
      test(`${label} → ${expected}`, () => {
        assert.equal(intrinsicPxOf(svg), expected);
      });
    }

    test('child element width/height ignored', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="45" height="45">' +
        '<rect width="9999" height="9999" fill="none"/></svg>';
      assert.equal(intrinsicPxOf(svg), 45);
    });

    test('no svg tag → 0', () => {
      assert.equal(intrinsicPxOf('not an svg string'), 0);
    });
  });

  describe('resizePieceSvg with shipped piece artwork', () => {
    for (const [set, intrinsic, viewBox] of [
      ['cburnett', 512, '0 0 45 45'],
      ['merida', 189, '0 0 50 50'],
      ['horsey', 512, '0 0 400 400'],
      ['icpieces', 368, '0 0 368 368'],
      ['california', 100, '-50 -60 478.77 511.58']
    ] as const) {
      test(`${set} keeps its artwork and viewBox at print resolution`, async () => {
        const source = await readFile(
          join(process.cwd(), 'public', 'piece', set, 'wK.svg'),
          'utf8'
        );
        assert.equal(intrinsicPxOf(source), intrinsic);
        const resized = resizePieceSvg(source, 473);
        assert.match(resized, /<svg\b[^>]*\bwidth="473"/);
        assert.match(resized, /<svg\b[^>]*\bheight="473"/);
        assert.ok(resized.includes(`viewBox="${viewBox}"`));
        assert.equal((resized.match(/\bwidth="473"/g) ?? []).length, 1);
        assert.equal((resized.match(/\bheight="473"/g) ?? []).length, 1);
        assert.equal(
          resized.slice(resized.indexOf('>') + 1),
          source.slice(source.indexOf('>') + 1),
          'piece artwork changed while resizing the root SVG'
        );
      });
    }
  });

  describe('Boundary conditions', () => {
    test('unsupported quality values cannot request excessive raster allocations', () => {
      for (const quality of [0, -1, 16, 100, NaN, Infinity]) {
        assert.equal(normalizeExportQuality(quality), 2);
        const surface = calculateRenderSurfaceSize(8, true, quality);
        assert.equal(surface.effectiveDPI, 600);
        assert.equal(surface.boardPixels, Math.round((8 / 2.54) * 600));
      }
      for (const quality of QUALITIES)
        assert.equal(normalizeExportQuality(quality), quality);
    });

    test('the minimum 1cm board remains renderable', () => {
      const surface = calculateRenderSurfaceSize(1, false, 1);
      assert.ok(surface.boardPixels > 0);
      assert.ok(surface.canvasWidth >= surface.boardPixels);
    });

    test('fractional physical sizes retain the requested DPI and pixel count', () => {
      const surface = calculateRenderSurfaceSize(5.25, true, 3);
      assert.equal(surface.boardPixels, calcBoardPixels(5.25, 3));
      assert.equal(surface.effectiveDPI, 900);
      assert.equal(surface.scaleFactor, 1);
    });
  });

  describe('Physical dimensions', () => {
    test('physicalBoardSizeCm matches input', () => {
      for (const cm of BOARD_SIZES) {
        const s = calculateRenderSurfaceSize(cm, true, 1);
        assert.equal(s.physicalBoardSizeCm, cm);
      }
    });

    test('physicalWidth ≈ boardSize × canvasWidth / boardPixels', () => {
      for (const cm of BOARD_SIZES) {
        const s = calculateRenderSurfaceSize(cm, true, 2);
        const expectedCm = (s.canvasWidth / s.effectiveDPI) * CM_PER_INCH;
        const diff = Math.abs(s.physicalWidthCm - expectedCm);
        assert.ok(diff < 0.01, `${cm}cm: physicalWidthCm mismatch by ${diff}`);
      }
    });
  });

  describe('formatFileSize', () => {
    test('B → KB → MB', () => {
      assert.equal(formatFileSize(512), '512 B');
      assert.equal(formatFileSize(2048), '2 KB');
      assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');
    });
  });

  describe('estimateFileSizes', () => {
    test('grows with resolution', () => {
      const small = estimateFileSizes(1000, 1000);
      const large = estimateFileSizes(4000, 4000);
      assert.ok(small.pngBytes > 0);
      assert.ok(small.jpegBytes > 0);
      assert.ok(large.pngBytes > small.pngBytes);
      assert.ok(large.jpegBytes > small.jpegBytes);
    });

    test('bytes-per-pixel falls as image grows', () => {
      const small = estimateFileSizes(1000, 1000);
      const large = estimateFileSizes(4000, 4000);
      const smallBpp = small.pngBytes / (1000 * 1000);
      const largeBpp = large.pngBytes / (4000 * 4000);
      assert.ok(largeBpp < smallBpp);
    });
  });

  describe('resizePieceSvg edge cases', () => {
    test('preserves other attributes (fill-rule, xmlns)', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" fill-rule="evenodd" viewBox="0 0 50 50" width="512" height="512">';
      const resized = resizePieceSvg(svg, 473);
      assert.ok(resized.includes('xmlns="http://www.w3.org/2000/svg"'));
      assert.ok(resized.includes('fill-rule="evenodd"'));
      assert.ok(resized.includes('width="473"'));
      assert.ok(resized.includes('height="473"'));
      assert.ok(resized.includes('viewBox="0 0 50 50"'));
    });

    test('no duplicate width/height attributes', () => {
      const svg = '<svg viewBox="0 0 45 45" width="45" height="45">';
      const resized = resizePieceSvg(svg, 473);
      const widthCount = (resized.match(/width="/g) || []).length;
      const heightCount = (resized.match(/height="/g) || []).length;
      assert.equal(widthCount, 1);
      assert.equal(heightCount, 1);
    });

    test('resizes even when target < intrinsic (caller gates this)', () => {
      const svg = '<svg viewBox="0 0 512 512" width="512" height="512">';
      const resized = resizePieceSvg(svg, 200);
      assert.ok(resized.includes('width="200"'));
      assert.ok(resized.includes('height="200"'));
    });
  });
});

describe('export state', () => {
  const VALID_CONFIG = {
    boardSize: 8,
    showCoords: true,
    exportQuality: 2,
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    pieceImages: { wK: {} as HTMLImageElement },
    flipped: false
  };
  type Config = typeof VALID_CONFIG;

  afterEach(resetExportState);

  test('accepts valid configurations at the size and FEN length limits', () => {
    for (const config of [
      VALID_CONFIG,
      { ...VALID_CONFIG, boardSize: 1 },
      { ...VALID_CONFIG, boardSize: 20 },
      { ...VALID_CONFIG, fen: VALID_CONFIG.fen.padEnd(93, ' ') }
    ])
      assert.doesNotThrow(() => validateExportConfig(config), config.fen);
  });

  test('rejects every invalid field with a message naming the problem', () => {
    const cases: [string, unknown, RegExp][] = [
      ['null config', null, /Config is null or undefined/],
      ['undefined config', undefined, /Config is null or undefined/],
      ['zero board size', { boardSize: 0 }, /Invalid boardSize: 0cm/],
      ['empty FEN', { fen: '' }, /FEN is missing/],
      [
        'overlong FEN',
        { fen: VALID_CONFIG.fen.padEnd(94, ' ') },
        /FEN exceeds maximum length of 93 characters/
      ],
      ['malformed FEN', { fen: '9/8 w - - 0 1' }, /Invalid FEN or Fairy FEN/],
      [
        'missing light square',
        { lightSquare: '' },
        /Square colors are missing/
      ],
      ['missing dark square', { darkSquare: '' }, /Square colors are missing/],
      [
        'non-hex light square',
        { lightSquare: '#GGGGGG' },
        /lightSquare is not a valid hex color/
      ],
      [
        'non-hex dark square',
        { darkSquare: '#ZZZZZZ' },
        /darkSquare is not a valid hex color/
      ],
      [
        'short hex',
        { lightSquare: '#fff' },
        /lightSquare is not a valid hex color/
      ],
      [
        'hex without hash',
        { lightSquare: 'ffffff' },
        /lightSquare is not a valid hex color/
      ],
      [
        'missing piece images',
        { pieceImages: null },
        /pieceImages is null or undefined/
      ],
      ['empty piece images', { pieceImages: {} }, /empty/],
      [
        'non-object piece images',
        { pieceImages: 'string' },
        /pieceImages is not an object: string/
      ]
    ];
    for (const [label, change, message] of cases) {
      const config =
        change === null || change === undefined
          ? change
          : { ...VALID_CONFIG, ...(change as Partial<Config>) };
      assert.throws(
        () => validateExportConfig(config as Config),
        message,
        label
      );
    }
  });

  test('cancel, pause, resume and reset move through the expected states', () => {
    const snapshot = () => ({ ...exportState });
    assert.deepEqual(snapshot(), { cancelled: false, paused: false });
    assert.doesNotThrow(checkCancellation);
    pauseExport();
    assert.deepEqual(snapshot(), { cancelled: false, paused: true });
    resumeExport();
    assert.deepEqual(snapshot(), { cancelled: false, paused: false });
    pauseExport();
    cancelExport();
    assert.deepEqual(snapshot(), { cancelled: true, paused: false });
    assert.throws(checkCancellation, /^Error: Export cancelled$/);
    resetExportState();
    assert.deepEqual(snapshot(), { cancelled: false, paused: false });
    assert.doesNotThrow(checkCancellation);
  });

  for (const [action, release] of [
    ['resume', resumeExport],
    ['cancel', cancelExport]
  ] as const) {
    test(`a paused export waits until ${action} releases it`, async (context) => {
      context.mock.timers.enable({ apis: ['setTimeout'] });
      pauseExport();
      let settled = false;
      const waiting = waitWhilePaused().then(() => {
        settled = true;
      });
      context.mock.timers.tick(1000);
      await Promise.resolve();
      assert.equal(settled, false);
      release();
      context.mock.timers.tick(100);
      await waiting;
      assert.equal(settled, true);
    });
  }

  test('export info reports the exact print surface for 8cm at 2×', () => {
    assert.deepEqual(getExportInfo(VALID_CONFIG), {
      canvasWidth: 2005,
      canvasHeight: 2005,
      displaySize: '2005 × 2005',
      exportWidth: 2005,
      exportHeight: 2005,
      requestedQuality: 2,
      actualQuality: 1,
      maxCanvasSize: 32767,
      willBeReduced: false,
      memoryEstimateMB: 15,
      isLargeExport: false,
      fileSizeEstimates: estimateFileSizes(2005, 2005),
      mode: 'print',
      physicalSizeCm: 8,
      physicalWidthCm: 8.49,
      physicalHeightCm: 8.49,
      effectiveDPI: 600,
      forceCoordinateBorder: false
    });
  });

  test('export info follows board size and quality presets', () => {
    for (const [boardSize, exportQuality, expected] of [
      [6, 4, { canvasWidth: 3007, effectiveDPI: 1200, mode: 'social' }],
      [4, 1, { canvasWidth: 500, effectiveDPI: 300, mode: 'print' }]
    ] as const) {
      const info = getExportInfo({ ...VALID_CONFIG, boardSize, exportQuality });
      assert.deepEqual(
        {
          canvasWidth: info.canvasWidth,
          effectiveDPI: info.effectiveDPI,
          mode: info.mode
        },
        expected
      );
      assert.equal(info.canvasHeight, info.canvasWidth);
      assert.equal(info.requestedQuality, exportQuality);
      assert.equal(info.physicalSizeCm, boardSize);
      assert.equal(info.willBeReduced, false);
    }
  });
});

describe('export jobs', () => {
  function failing(message: string, inner?: string) {
    return async () => {
      throw new Error(
        message,
        inner === undefined ? undefined : { cause: new Error(inner) }
      );
    };
  }

  describe('runExportJobs', () => {
    test('keeps exporting the other formats after one fails', async () => {
      const ran: string[] = [];
      const outcome = await runExportJobs([
        { label: 'PNG', run: async () => ran.push('png') },
        {
          label: 'SVG',
          run: failing(
            'SVG export failed: wrapped',
            'Vector artwork is missing'
          )
        },
        { label: 'JPEG', run: async () => ran.push('jpeg') }
      ]);

      assert.deepEqual(ran, ['png', 'jpeg']);
      assert.deepEqual(outcome.done, ['PNG', 'JPEG']);
      assert.deepEqual(outcome.failed, [
        { label: 'SVG', reason: 'Vector artwork is missing' }
      ]);
    });

    test('stops at once when the user cancels', async () => {
      const ran: string[] = [];
      await assert.rejects(
        runExportJobs([
          { label: 'PNG', run: failing('Export cancelled') },
          { label: 'SVG', run: async () => ran.push('svg') }
        ]),
        /Export cancelled/
      );
      assert.deepEqual(ran, []);
    });
  });

  describe('exportFailureReason', () => {
    test('reports the innermost cause', () => {
      const error = new Error('PNG export failed: outer', {
        cause: new Error('middle', { cause: new Error('Canvas is too large') })
      });
      assert.equal(exportFailureReason(error), 'Canvas is too large');
    });

    test('accepts values that are not errors', () => {
      assert.equal(exportFailureReason('offline'), 'offline');
    });
  });

  describe('summariseExport', () => {
    test('a complete export stays silent', () => {
      assert.equal(summariseExport({ done: ['PNG', 'SVG'], failed: [] }), null);
    });

    test('partial success is a warning that names the failure', () => {
      assert.deepEqual(
        summariseExport({
          done: ['PNG'],
          failed: [{ label: 'SVG', reason: 'Vector artwork is missing' }]
        }),
        {
          type: 'warning',
          message: 'PNG downloaded. SVG failed: Vector artwork is missing'
        }
      );
    });

    test('one shared reason is reported once', () => {
      const reason = 'The black rook artwork could not be loaded.';
      assert.deepEqual(
        summariseExport({
          done: [],
          failed: ['JPEG', 'PNG', 'SVG'].map((label) => ({ label, reason }))
        }),
        { type: 'error', message: `Export failed: ${reason}` }
      );
    });

    test('nothing saved is an error', () => {
      assert.equal(
        summariseExport({
          done: [],
          failed: [{ label: 'PNG', reason: 'Canvas is too large' }]
        })?.type,
        'error'
      );
    });
  });
});

describe('export resources', () => {
  afterEach(() => {
    restoreStubs();
    resetExportState();
  });

  const VECTOR =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="45" height="45"><path d="M0 0h45v45H0z"/></svg>';

  class TestImage extends EventTarget {
    complete = false;
    naturalWidth = 0;
    naturalHeight = 0;
    src = '';
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    listeners = new Set<EventListenerOrEventListenerObject>();

    override addEventListener(
      name: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: AddEventListenerOptions | boolean
    ) {
      if (listener) this.listeners.add(listener);
      super.addEventListener(name, listener, options);
    }

    override removeEventListener(
      name: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: EventListenerOptions | boolean
    ) {
      if (listener) this.listeners.delete(listener);
      super.removeEventListener(name, listener, options);
    }

    get element() {
      return this as unknown as HTMLImageElement;
    }
  }

  function readyImage(src: string, size = 1024) {
    const image = new TestImage();
    image.src = src;
    image.complete = true;
    image.naturalWidth = image.naturalHeight = size;
    return image;
  }

  function resolutionRuntime(fail = false) {
    const created: TestImage[] = [];
    const revoked: string[] = [];
    const blobs = new Map<string, Blob>();
    let objectUrlId = 0;
    stubProperty(URL, 'createObjectURL', (blob: Blob) => {
      const url = `blob:resource-test-${++objectUrlId}`;
      blobs.set(url, blob);
      return url;
    });
    stubProperty(URL, 'revokeObjectURL', (url: string) => {
      revoked.push(url);
      blobs.delete(url);
    });
    stubGlobal(
      'Image',
      class extends TestImage {
        constructor() {
          super();
          created.push(this);
          queueMicrotask(async () => {
            if (fail) {
              this.onerror?.();
              return;
            }
            const text = await blobs.get(this.src)!.text();
            this.naturalWidth = Number(/width="(\d+)"/.exec(text)?.[1]);
            this.naturalHeight = Number(/height="(\d+)"/.exec(text)?.[1]);
            this.complete = true;
            this.onload?.();
          });
        }
      }
    );
    return { created, revoked, blobs };
  }

  test('concurrent high resolution exports fetch and decode each source once, then revoke its URL', async () => {
    const runtime = resolutionRuntime();
    let requests = 0;
    const pending = deferred<void>();
    stubGlobal('fetch', async () => {
      requests++;
      await pending.promise;
      return new Response(VECTOR);
    });
    const image = readyImage('https://pieces.test/shared-resolution.svg', 45);
    const first = ensurePieceResolution(image.element, 512);
    const second = ensurePieceResolution(image.element, 512);
    const source = fetchPieceSvgText(image.src);
    assert.equal(requests, 1);
    pending.resolve();
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a, b);
    assert.equal(await source, VECTOR);
    assert.equal(runtime.created.length, 1);
    assert.equal(a.naturalWidth, 512);
    assert.equal(runtime.revoked.length, 1);
    assert.equal(runtime.blobs.size, 0);
    assert.equal(runtime.created[0]!.onload, null);
    assert.equal(runtime.created[0]!.onerror, null);
    assert.equal(await ensurePieceResolution(image.element, 512), a);
    assert.equal(requests, 1);
    assert.equal(runtime.created.length, 1);
  });

  test('failed high resolution decoding revokes its URL and permits retry', async (context) => {
    context.mock.method(console, 'warn', () => {});
    const runtime = resolutionRuntime(true);
    let requests = 0;
    stubGlobal('fetch', async () => {
      requests++;
      return new Response(VECTOR);
    });
    const image = readyImage('https://pieces.test/retry-resolution.svg', 45);
    assert.equal(
      await ensurePieceResolution(image.element, 256),
      image.element
    );
    assert.equal(
      await ensurePieceResolution(image.element, 256),
      image.element
    );
    assert.equal(runtime.created.length, 2);
    assert.equal(runtime.revoked.length, 2);
    assert.equal(runtime.blobs.size, 0);
    assert.equal(
      requests,
      1,
      'the successful SVG response is reused for retry'
    );
  });

  test('a stalled high resolution decode times out and releases its URL and handlers', async (context) => {
    context.mock.method(console, 'warn', () => {});
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const created: TestImage[] = [];
    const revoked: string[] = [];
    stubGlobal(
      'Image',
      class extends TestImage {
        constructor() {
          super();
          created.push(this);
        }
      }
    );
    stubProperty(URL, 'createObjectURL', () => 'blob:stalled-resolution');
    stubProperty(URL, 'revokeObjectURL', (url: string) => revoked.push(url));
    const image = readyImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VECTOR)}`,
      45
    );
    const pending = ensurePieceResolution(image.element, 513);
    await Promise.resolve();
    assert.equal(created.length, 1);
    context.mock.timers.tick(10000);
    assert.equal(await pending, image.element);
    assert.deepEqual(revoked, ['blob:stalled-resolution']);
    assert.equal(created[0]!.onload, null);
    assert.equal(created[0]!.onerror, null);
  });

  test('high resolution decoded-image cache is bounded by pixels, not only image count', async () => {
    const runtime = resolutionRuntime();
    let requests = 0;
    stubGlobal('fetch', async () => {
      requests++;
      return new Response(VECTOR);
    });
    const pieces = Array.from({ length: 5 }, (_, index) =>
      readyImage(`https://pieces.test/pixel-budget-${index}.svg`, 45)
    );
    for (const image of pieces)
      await ensurePieceResolution(image.element, 2048);
    assert.equal(runtime.created.length, 5);
    await ensurePieceResolution(pieces[0]!.element, 2048);
    assert.equal(runtime.created.length, 6, 'oldest 2048px image was evicted');
    assert.equal(
      requests,
      5,
      'small SVG text remains cached after pixel eviction'
    );
    assert.equal(runtime.revoked.length, 6);
  });

  test('inline SVG letter artwork can be upgraded without a network request', async () => {
    const runtime = resolutionRuntime();
    stubGlobal('fetch', () => assert.fail('inline SVG must not fetch'));
    const image = readyImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VECTOR)}`,
      45
    );
    const upgraded = await ensurePieceResolution(image.element, 512);
    assert.equal(upgraded.naturalWidth, 512);
    assert.equal(runtime.created.length, 1);
    assert.equal(runtime.revoked.length, 1);
  });

  test('dimension-only SVG artwork is rendered at the requested print resolution', async () => {
    const runtime = resolutionRuntime();
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="368" height="368"><path d="M0 0h368v368H0z"/></svg>';
    const image = readyImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      368
    );
    const upgraded = await ensurePieceResolution(image.element, 473);
    assert.equal(upgraded.naturalWidth, 473);
    assert.equal(upgraded.naturalHeight, 473);
    assert.equal(runtime.created.length, 1);
    assert.equal(runtime.revoked.length, 1);
    assert.equal(runtime.blobs.size, 0);
  });

  test('image waiting preserves owner handlers and cleans listeners after timeout or load', async () => {
    const image = new TestImage();
    const onload = () => {};
    image.onload = onload;
    const timedOut = waitForPieceImage(image.element, 1);
    assert.equal(image.listeners.size, 1);
    await timedOut;
    assert.equal(image.listeners.size, 0);
    assert.equal(image.onload, onload);
    const loaded = waitForPieceImage(image.element, 10000);
    image.dispatchEvent(new Event('load'));
    await loaded;
    assert.equal(image.listeners.size, 0);
    assert.equal(image.onload, onload);
  });

  interface Fill {
    color: string;
    operation: string;
    width: number;
    height: number;
  }

  function canvasRuntime() {
    const canvases: Array<ReturnType<typeof makeCanvas>> = [];
    function makeCanvas() {
      const fills: Fill[] = [];
      const drawings: unknown[] = [];
      const context = {
        fillStyle: '',
        globalCompositeOperation: 'source-over',
        save() {},
        restore() {},
        clearRect() {},
        fillRect(_x: number, _y: number, width: number, height: number) {
          fills.push({
            color: context.fillStyle,
            operation: context.globalCompositeOperation,
            width,
            height
          });
        },
        drawImage(image: unknown) {
          drawings.push(image);
        }
      };
      const canvas = {
        width: 0,
        height: 0,
        fills,
        drawings,
        context,
        encodedType: '',
        contextOptions: null as CanvasRenderingContext2DSettings | null,
        getContext(_type: string, options?: CanvasRenderingContext2DSettings) {
          canvas.contextOptions = options ?? null;
          return context;
        },
        toDataURL: () => 'data:image/png;base64,piece',
        toBlob(callback: (blob: Blob) => void, type: string) {
          canvas.encodedType = type;
          callback(new Blob(['image'], { type }));
        }
      };
      return canvas;
    }
    stubGlobal('document', {
      createElement: (name: string) => {
        assert.equal(name, 'canvas');
        const canvas = makeCanvas();
        canvases.push(canvas);
        return canvas;
      }
    });
    return canvases;
  }

  function renderConfig(pieceImages: Record<string, HTMLImageElement>) {
    return {
      boardSize: 2,
      showCoords: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false,
      fen: '8/8/8/8/8/8/PP6/8 w - - 0 1',
      pieceImages,
      exportQuality: 1,
      squarePattern: 'solid' as const
    };
  }

  test('canvas and SVG export ignore unused loading palette images and render only placed pieces', async () => {
    const canvases = canvasRuntime();
    const used = readyImage(`data:image/svg+xml,${encodeURIComponent(VECTOR)}`);
    const unused = new TestImage();
    let unusedTouched = false;
    Object.defineProperty(unused, 'complete', {
      get() {
        unusedTouched = true;
        throw new Error('unused palette artwork must not be inspected');
      }
    });
    const palette = Object.fromEntries(
      Array.from({ length: 206 }, (_, index) => [
        `unused-${index}`,
        unused.element
      ])
    );
    const config = renderConfig({ ...palette, wP: used.element });
    const canvas = await createUltraQualityCanvas(config);
    assert.equal(canvases.length, 1);
    assert.equal(canvases[0]!.drawings.length, 2);
    assert.ok(canvases[0]!.drawings.every((image) => image === used.element));
    assert.ok(canvas.width > 0);
    const svg = await generateBoardSVG(config);
    assert.equal((svg.match(/<symbol /g) ?? []).length, 1);
    assert.equal((svg.match(/<use /g) ?? []).length, 2);
    assert.equal(unusedTouched, false);
  });

  test('JPEG renders once on an opaque white canvas; PNG keeps transparency', async () => {
    const canvases = canvasRuntime();
    const config = renderConfig({
      wP: readyImage('data:image/png,pawn').element
    });
    const jpeg = await createRasterBlob(config, 'jpeg');
    assert.equal(jpeg.type, 'image/jpeg');
    assert.equal(canvases.length, 1, 'no second full-size JPEG canvas');
    const [jpegCanvas] = canvases;
    assert.equal(jpegCanvas!.contextOptions?.alpha, false);
    const background = jpegCanvas!.fills[0]!;
    assert.equal(background.color, '#fff');
    assert.ok(background.width > 0 && background.height > 0);
    assert.ok(
      jpegCanvas!.fills.every((fill) => fill.operation === 'source-over'),
      'JPEG needs no full-size compositing pass'
    );
    assert.equal(
      jpegCanvas!.width,
      0,
      'backing pixels released after encoding'
    );
    assert.equal(jpegCanvas!.height, 0);
    const png = await createRasterBlob(config, 'png');
    assert.equal(png.type, 'image/png');
    assert.equal(canvases.length, 2);
    assert.equal(canvases[1]!.contextOptions?.alpha, true);
    assert.ok(
      canvases[1]!.fills.every((fill) => fill.color !== '#fff'),
      'PNG must not paint transparent margins white'
    );
  });
});

describe('SVG metadata', () => {
  test('SVG metadata escapes XML controls without changing Unicode text', () => {
    assert.equal(
      escapeXmlAttr('A & B: "<şahmat>"'),
      'A &amp; B: &quot;&lt;şahmat&gt;&quot;'
    );
  });
});

describe('SVG piece fetching', () => {
  const FEN = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
  const INLINE_SVG = `data:image/svg+xml,${encodeURIComponent('<svg viewBox="0 0 45 45"><path d="M0 0h45v45H0z"/></svg>')}`;
  const requests = new Map<string, number>();
  let server: TestServer;

  before(async () => {
    const artwork = new Map(
      await Promise.all(
        ['wK.svg', 'bK.svg'].map(
          async (file) =>
            [
              file,
              await readFile(join(process.cwd(), 'public/piece/cburnett', file))
            ] as const
        )
      )
    );
    server = await serve((req, res) => {
      const path = req.url ?? '/';
      const count = (requests.get(path) ?? 0) + 1;
      requests.set(path, count);
      const [, mode, set, file] = path.split('/');
      const data = set === 'cburnett' ? artwork.get(file ?? '') : undefined;
      if (
        mode === 'unavailable' ||
        (mode === 'recover' && count <= 3) ||
        (mode === 'flaky' && count < 3)
      ) {
        res.writeHead(503).end();
      } else if (mode === 'invalid') {
        res
          .writeHead(200, { 'content-type': 'text/html' })
          .end('<html>Artwork unavailable</html>');
      } else if (mode === 'missing' || !data) {
        res.writeHead(404).end();
      } else {
        res.writeHead(200, { 'content-type': 'image/svg+xml' }).end(data);
      }
    });
  });

  after(() => server.close());

  const image = (src: string) =>
    ({
      complete: true,
      naturalWidth: 45,
      naturalHeight: 45,
      src,
      currentSrc: src
    }) as unknown as HTMLImageElement;

  const configFor = (pieceImages: Record<string, HTMLImageElement>) => ({
    boardSize: 8,
    showCoords: false,
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    flipped: false,
    fen: FEN,
    pieceImages,
    showCoordinateBorder: false,
    exportQuality: 4
  });

  const kingFrom = (src: string) =>
    configFor({ wK: image(src), bK: image(INLINE_SVG) });

  const unavailable = /Vector artwork is unavailable for wK/;

  test('retries a failing request and still embeds vector pieces', async () => {
    const svg = await generateBoardSVG(
      configFor({
        wK: image(`${server.url}/flaky/cburnett/wK.svg`),
        bK: image(`${server.url}/flaky/cburnett/bK.svg`)
      })
    );
    assert.equal(requests.get('/flaky/cburnett/wK.svg'), 3);
    assert.equal(requests.get('/flaky/cburnett/bK.svg'), 3);
    assert.equal(svg.match(/<symbol /g)?.length, 2);
    assert.doesNotMatch(svg, /<image/);
  });

  test('does not retry when the artwork does not exist', async () => {
    assert.equal(
      await fetchPieceSvgText(`${server.url}/missing/cburnett/wQ.svg`),
      null
    );
    assert.equal(requests.get('/missing/cburnett/wQ.svg'), 1);
  });

  for (const [mode, count, warnings] of [
    ['unavailable', 3, 1],
    ['missing', 1, 0],
    ['invalid', 1, 0]
  ] as const) {
    test(`rejects SVG export instead of rasterizing ${mode} artwork`, async (context) => {
      const warned = captureConsole(context, 'warn');
      const url = `${server.url}/${mode}/cburnett/wK.svg`;
      await assert.rejects(getSVGBlob(kingFrom(url)), unavailable);
      assert.equal(requests.get(`/${mode}/cburnett/wK.svg`), count);
      assert.deepEqual(
        warned(),
        Array(warnings).fill(
          `SVG export: piece artwork could not be fetched: ${url}`
        )
      );
    });
  }

  test('an export can be retried successfully after the server recovers', async (context) => {
    const warned = captureConsole(context, 'warn');
    const config = kingFrom(`${server.url}/recover/cburnett/wK.svg`);
    await assert.rejects(getSVGBlob(config), unavailable);
    assert.equal(warned().length, 1);
    const blob = await getSVGBlob(config);
    const svg = await blob.text();
    assert.equal(blob.type, 'image/svg+xml;charset=utf-8');
    assert.equal(requests.get('/recover/cburnett/wK.svg'), 4);
    assert.equal(svg.match(/<symbol /g)?.length, 2);
    assert.doesNotMatch(svg, /<image|data:image\//);
  });

  test('rejects raster sources instead of embedding them in an SVG file', async () => {
    await assert.rejects(
      getSVGBlob(kingFrom('data:image/png;base64,cG5n')),
      unavailable
    );
  });
});

describe('SVG vector pieces', () => {
  const PUBLIC_DIR = join(process.cwd(), 'public');

  const PIECE_DIR = join(PUBLIC_DIR, 'piece');

  const SVG_TOTAL_PX =
    SVG_BOARD_PX + SVG_BOARD_PX * 0.05 + boardOutlineWidth(SVG_BOARD_PX) * 2;

  function physicalCm(boardCm: number): string {
    return `${Number((boardCm * (SVG_TOTAL_PX / SVG_BOARD_PX)).toFixed(2))}cm`;
  }

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const PIECE_KEYS = [
    'wK',
    'wQ',
    'wR',
    'wB',
    'wN',
    'wP',
    'bK',
    'bQ',
    'bR',
    'bB',
    'bN',
    'bP'
  ];

  let server: TestServer;

  before(async () => {
    server = await serve((req, res) => {
      const file = resolve(
        PUBLIC_DIR,
        decodeURIComponent((req.url ?? '/').replace(/^\//, ''))
      );
      if (!file.startsWith(PUBLIC_DIR + sep)) {
        res.writeHead(404).end();
        return;
      }
      readFile(file).then(
        (data) =>
          res.writeHead(200, { 'content-type': 'image/svg+xml' }).end(data),
        () => res.writeHead(404).end()
      );
    });
  });

  after(() => server.close());

  function fakeImg(src: string, naturalWidth = 512): HTMLImageElement {
    return {
      complete: true,
      naturalWidth,
      naturalHeight: naturalWidth,
      src,
      currentSrc: src
    } as unknown as HTMLImageElement;
  }

  function pieceImagesFor(set: string): Record<string, HTMLImageElement> {
    const out: Record<string, HTMLImageElement> = {};
    for (const key of PIECE_KEYS) {
      out[key] = fakeImg(`${server.url}/piece/${set}/${key}.svg`);
    }
    return out;
  }

  function baseConfig(
    pieceImages: Record<string, HTMLImageElement>,
    fen: string = START_FEN,
    boardSize = 8
  ) {
    return {
      boardSize,
      showCoords: true,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false,
      fen,
      pieceImages,
      showCoordinateBorder: true,
      exportQuality: 4
    };
  }

  function collectIds(svg: string): string[] {
    return [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
  }

  function collectHrefRefs(svg: string): string[] {
    return [...svg.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]!);
  }

  function collectUrlRefs(svg: string): string[] {
    return [...svg.matchAll(/url\(#([^)\s]+)\)/g)].map((m) => m[1]!);
  }

  function countMatches(svg: string, re: RegExp): number {
    return (svg.match(re) ?? []).length;
  }

  function pieceCountInFen(fen: string): number {
    const boardPart = fen.split(' ')[0] ?? '';
    return (boardPart.match(/[a-zA-Z]/g) ?? []).length;
  }

  describe('buildPieceVector (real piece files)', () => {
    test('extracts viewBox and non-empty content for cburnett wK', async () => {
      const text = await readFile(
        join(PIECE_DIR, 'cburnett', 'wK.svg'),
        'utf8'
      );
      const vector = buildPieceVector(text);
      assert.ok(vector, 'vector must not be null');
      assert.equal(vector!.viewBox, '0 0 45 45');
      assert.ok(vector!.content.length > 100);
      assert.ok(vector!.content.includes('<path'));
    });

    test('extracts viewBox for mm-based sets (merida)', async () => {
      const text = await readFile(join(PIECE_DIR, 'merida', 'wK.svg'), 'utf8');
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector!.viewBox, '0 0 50 50');
    });

    test('extracts viewBox for pt-based sets (horsey)', async () => {
      const text = await readFile(join(PIECE_DIR, 'horsey', 'wK.svg'), 'utf8');
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector!.viewBox, '0 0 400 400');
    });

    test('extracts negative-origin viewBox (california)', async () => {
      const text = await readFile(
        join(PIECE_DIR, 'california', 'wK.svg'),
        'utf8'
      );
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector!.viewBox, '-50 -60 478.77 511.58');
    });

    test('synthesizes viewBox for viewBox-less sets (icpieces)', async () => {
      const text = await readFile(
        join(PIECE_DIR, 'icpieces', 'wK.svg'),
        'utf8'
      );
      assert.ok(!/viewBox/i.test(text.split('>')[0] ?? ''));
      const vector = buildPieceVector(text);
      assert.ok(vector, 'icpieces must get a synthesized viewBox');
      assert.equal(vector!.viewBox, '0 0 368 368');
    });

    test('strips XML declaration and DOCTYPE', () => {
      const text =
        '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect/></svg>';
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector!.content, '<rect/>');
      assert.ok(!vector!.content.includes('<?xml'));
    });

    test('returns null for non-SVG text', () => {
      assert.equal(buildPieceVector('hello world'), null);
      assert.equal(buildPieceVector(''), null);
    });

    test('returns null for empty SVG body', () => {
      assert.equal(buildPieceVector('<svg viewBox="0 0 10 10"></svg>'), null);
    });

    test('returns null when neither viewBox nor dimensions exist', () => {
      assert.equal(buildPieceVector('<svg><rect/></svg>'), null);
    });
  });

  describe('namespacePieceIds', () => {
    test('prefixes id definitions, url() refs and href refs', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content:
          '<defs><linearGradient id="a"><stop/></linearGradient>' +
          '<filter id="b"><feGaussianBlur/></filter></defs>' +
          '<path fill="url(#a)" filter="url(#b)"/>' +
          '<use href="#a"/>'
      };
      const out = namespacePieceIds(vector, 'P-');
      assert.ok(out.includes('id="P-a"'));
      assert.ok(out.includes('id="P-b"'));
      assert.ok(out.includes('url(#P-a)'));
      assert.ok(out.includes('url(#P-b)'));
      assert.ok(out.includes('href="#P-a"'));
      assert.ok(!out.includes('id="a"'));
      assert.ok(!out.includes('url(#a)'));
    });

    test('does not corrupt attributes that merely end with "id"', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content: '<path grid="1" solid-color="#fff" id="x" xlink:href="#x"/>'
      };
      const out = namespacePieceIds(vector, 'P-');
      assert.ok(out.includes('grid="1"'));
      assert.ok(out.includes('solid-color="#fff"'));
      assert.ok(out.includes('id="P-x"'));
      assert.ok(out.includes('href="#P-x"'));
    });

    test('handles ids with digits, dashes and underscores', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content: '<g id="grad-1_a"/><path fill="url(#grad-1_a)"/>'
      };
      const out = namespacePieceIds(vector, 'cv-p-wK-');
      assert.ok(out.includes('id="cv-p-wK-grad-1_a"'));
      assert.ok(out.includes('url(#cv-p-wK-grad-1_a)'));
    });
  });

  describe('generateBoardSVG end-to-end: cburnett', () => {
    let svg = '';

    before(async () => {
      svg = await generateBoardSVG(baseConfig(pieceImagesFor('cburnett')));
    });

    test('output is a complete SVG document', () => {
      assert.ok(svg.startsWith('<svg'));
      assert.ok(svg.endsWith('</svg>'));
    });

    test('pieces are TRUE inline vectors — zero <image> raster embeds', () => {
      assert.equal(countMatches(svg, /<image\b/g), 0);
      assert.ok(!svg.includes('data:image/'), 'no data-URL images allowed');
      assert.ok(!svg.includes('base64'), 'no base64 payloads allowed');
    });

    test('12 piece symbols defined, 32 pieces placed via <use>', () => {
      assert.equal(countMatches(svg, /<symbol /g), 12);
      assert.equal(countMatches(svg, /<use /g), pieceCountInFen(START_FEN));
      assert.equal(countMatches(svg, /<use /g), 32);
    });

    test('all symbol ids follow cv-p-{key} scheme', () => {
      for (const key of PIECE_KEYS) {
        assert.ok(
          svg.includes(`<symbol id="cv-p-${key}"`),
          `missing symbol for ${key}`
        );
      }
    });

    test('every href reference resolves to a defined symbol', () => {
      const ids = new Set(collectIds(svg));
      for (const ref of collectHrefRefs(svg)) {
        assert.ok(ids.has(ref), `dangling href reference: #${ref}`);
      }
    });

    test('a plain board emits no url(#...) references', () => {
      assert.deepEqual(collectUrlRefs(svg), []);
    });

    test('every url(#...) reference of a hatched board resolves to a defined id', async () => {
      const hatched = await generateBoardSVG({
        ...baseConfig(pieceImagesFor('cburnett')),
        squarePattern: 'hatched'
      });
      const refs = collectUrlRefs(hatched);
      assert.ok(
        refs.length > 0,
        'a hatched board must reference its pattern and halo definitions'
      );
      const ids = new Set(collectIds(hatched));
      assert.deepEqual(
        refs.filter((ref) => !ids.has(ref)),
        [],
        'dangling url() references'
      );
    });

    test('all ids in the document are unique', () => {
      const ids = collectIds(svg);
      assert.equal(new Set(ids).size, ids.length, 'duplicate id detected');
    });

    test('source viewBox preserved verbatim in every symbol', async () => {
      for (const key of PIECE_KEYS) {
        const text = await readFile(
          join(PIECE_DIR, 'cburnett', `${key}.svg`),
          'utf8'
        );
        const vector = buildPieceVector(text);
        assert.ok(vector);
        assert.ok(
          svg.includes(`<symbol id="cv-p-${key}" viewBox="${vector!.viewBox}"`),
          `viewBox lost for ${key}`
        );
      }
    });

    test('vector path data is preserved losslessly (every source d= attr present)', async () => {
      for (const key of PIECE_KEYS) {
        const text = await readFile(
          join(PIECE_DIR, 'cburnett', `${key}.svg`),
          'utf8'
        );
        const paths = [...text.matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]);
        assert.ok(paths.length > 0, `${key} has no paths?`);
        for (const d of paths) {
          assert.ok(svg.includes(`d="${d}"`), `path data lost for ${key}`);
        }
      }
    });

    test('physical print size keeps the 8cm board and adds coords + outline', () => {
      assert.ok(svg.includes(`width="${physicalCm(8)}"`));
      assert.ok(svg.includes(`height="${physicalCm(8)}"`));
      assert.ok(svg.includes(`viewBox="0 0 ${SVG_TOTAL_PX} ${SVG_TOTAL_PX}"`));
    });

    test('64 squares alternate between the two square colours', () => {
      assert.equal(countMatches(svg, /<rect [^>]*fill="#f0d9b5"/g), 32);
      assert.equal(countMatches(svg, /<rect [^>]*fill="#b58863"/g), 32);
      assert.equal(countMatches(svg, /<rect /g), 67);
    });

    test('coordinate labels are present (a-h, 1-8)', () => {
      for (const ch of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', '1', '8']) {
        assert.ok(
          svg.includes(`>${ch}</text>`),
          `missing coordinate label ${ch}`
        );
      }
    });
  });

  describe('generateBoardSVG end-to-end: cardinal (ID-heavy set)', () => {
    let svg = '';

    before(async () => {
      svg = await generateBoardSVG(baseConfig(pieceImagesFor('cardinal')));
    });

    test('zero <image> embeds even with gradient/filter pieces', () => {
      assert.equal(countMatches(svg, /<image\b/g), 0);
    });

    test('ids remain unique despite 8 pawns sharing gradient defs', () => {
      const ids = collectIds(svg);
      assert.equal(ids.length, 42);
      assert.equal(
        new Set(ids).size,
        ids.length,
        'duplicate id across symbols'
      );
    });

    test('all url(#...) gradient/filter references resolve', () => {
      const ids = new Set(collectIds(svg));
      const refs = collectUrlRefs(svg);
      assert.ok(refs.length > 0, 'cardinal must produce url(#...) references');
      for (const ref of refs) {
        assert.ok(ids.has(ref), `dangling url() reference: #${ref}`);
      }
    });

    test('gradient definitions are inlined', () => {
      assert.ok(svg.includes('<linearGradient'));
      assert.ok(svg.includes('<filter'));
    });
  });

  describe('generateBoardSVG end-to-end: icpieces (viewBox-less)', () => {
    let svg = '';

    before(async () => {
      svg = await generateBoardSVG(baseConfig(pieceImagesFor('icpieces')));
    });

    test('viewBox-less pieces are still inlined as vectors (synthesized viewBox)', () => {
      assert.equal(countMatches(svg, /<image\b/g), 0);
      assert.equal(countMatches(svg, /<symbol /g), 12);
      assert.ok(svg.includes('viewBox="0 0 368 368"'));
    });

    test('all references resolve and ids stay unique', () => {
      const ids = new Set(collectIds(svg));
      for (const ref of collectHrefRefs(svg)) {
        assert.ok(ids.has(ref), `dangling reference #${ref}`);
      }
      const allIds = collectIds(svg);
      assert.equal(new Set(allIds).size, allIds.length);
    });
  });

  describe('generateBoardSVG physical size across board sizes', () => {
    test('raster quality presets do not alter vector artwork or physical SVG size', async () => {
      const config = baseConfig(pieceImagesFor('cburnett'));
      const original = await generateBoardSVG({ ...config, exportQuality: 1 });
      for (const exportQuality of [2, 3, 4]) {
        assert.equal(
          await generateBoardSVG({ ...config, exportQuality }),
          original
        );
      }
    });
    test('4cm and 6cm boards scale with coords + outline', async () => {
      for (const [cm, expected] of [
        [4, physicalCm(4)],
        [6, physicalCm(6)]
      ] as const) {
        const out = await generateBoardSVG(
          baseConfig(pieceImagesFor('cburnett'), START_FEN, cm)
        );
        assert.ok(out.includes(`width="${expected}"`), `${cm}cm width`);
        assert.ok(out.includes(`height="${expected}"`), `${cm}cm height`);
      }
    });

    test('few-piece position: symbol/use counts match FEN', async () => {
      const fen = '8/8/8/8/8/5K2/8/4k2R w - - 0 1';
      const out = await generateBoardSVG(
        baseConfig(pieceImagesFor('cburnett'), fen)
      );
      assert.equal(countMatches(out, /<use /g), pieceCountInFen(fen));
      assert.equal(countMatches(out, /<symbol /g), 3);
    });

    test('a flipped board keeps every piece but changes their placement', async () => {
      const config = baseConfig(pieceImagesFor('cburnett'));
      const normal = await generateBoardSVG(config);
      const flipped = await generateBoardSVG({ ...config, flipped: true });
      assert.equal(countMatches(flipped, /<use /g), 32);
      assert.notEqual(flipped, normal);
    });
  });

  describe('fairy SVG export', () => {
    test('reports missing artwork instead of producing a diagram with missing pieces', async () => {
      await assert.rejects(
        generateBoardSVG(
          baseConfig(
            { wK: fakeImg(`${server.url}/piece/cburnett/wK.svg`) },
            '-Q7/8/8/8/8/8/8/7K w - - 0 1'
          )
        ),
        /neutral queen artwork could not be loaded/
      );
    });
    test('preserves neutral and rotated artwork instead of replacing it with base pieces', async () => {
      const images = {
        nQ180: fakeImg(`${server.url}/fairypiece/cburnett/nQ180.svg`),
        bN270: fakeImg(`${server.url}/fairypiece/cburnett/bN270.svg`),
        wK: fakeImg(`${server.url}/piece/cburnett/wK.svg`)
      };
      const out = await generateBoardSVG(
        baseConfig(images, '-*2Q7/1*3n6/8/8/8/8/8/7K w - - 0 1')
      );
      assert.equal(countMatches(out, /<use /g), 3);
      assert.equal(countMatches(out, /<symbol /g), 3);
      assert.match(out, /rotate\(180 50 50\)/);
      assert.match(out, /rotate\(270 50 50\)/);
      const ids = collectIds(out);
      assert.equal(new Set(ids).size, ids.length);
      for (const ref of collectUrlRefs(out))
        assert.ok(ids.includes(ref), `unresolved ${ref}`);
    });
  });
});

describe('safe file names', () => {
  describe('stripForbiddenNameChars', () => {
    test('drops characters Windows and Linux reject', () => {
      assert.equal(
        stripForbiddenNameChars('a<b>c:d"e/f\\g|h?i*j\u0000k'),
        'abcdefghijk'
      );
    });

    test('keeps commas, dashes and non-Latin letters', () => {
      assert.equal(stripForbiddenNameChars('Şahmat, ağ-1'), 'Şahmat, ağ-1');
    });
  });

  describe('toSafeName', () => {
    test('falls back when nothing usable is left', () => {
      assert.equal(toSafeName('  ..?*  ', 'chessboard'), 'chessboard');
    });

    test('replaces spaces and trims edge dots', () => {
      assert.equal(toSafeName(' my diagram. ', 'x'), 'my_diagram');
      assert.equal(toSafeName('.hidden', 'x'), 'hidden');
    });

    test('suffixes Windows reserved device names', () => {
      assert.equal(toSafeName('CON', 'x'), 'CON_');
      assert.equal(toSafeName('lpt1', 'x'), 'lpt1_');
      assert.equal(toSafeName('console', 'x'), 'console');
    });

    test('caps the length', () => {
      assert.equal(toSafeName('a'.repeat(300), 'x').length, 80);
    });

    test('is stable when sanitised again', () => {
      const once = toSafeName('Opening & Endgame: part 2', 'x');
      assert.equal(toSafeName(once, 'x'), once);
    });
  });
});
