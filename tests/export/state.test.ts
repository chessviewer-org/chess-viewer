import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { estimateFileSizes } from '@/lib/platform/imageOptimizer';
import {
  exportFailureReason,
  runExportJobs,
  summariseExport
} from '@/modules/export/delivery/exportJobs';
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
} from '@/modules/export/delivery/exportState';

import './exportFixtures';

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
