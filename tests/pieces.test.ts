import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { FAIRY_WALKS } from '@/shared/constants/fairyCatalogue';
import { parseFEN } from '@/shared/utils/fenParser';
import { requestedPieceMap } from '@/shared/utils/pieceRequest';
import { inlinePieceSources } from '@/shared/utils/pieceSources';
import { fetchPieceSvgText } from '@/shared/utils/pieceSvg';
import {
  getCachedPieceStyle,
  getDisplayablePieceStyle,
  loadExportPieces,
  preloadPieceStyle
} from '@/shared/utils/pieceUtils';
import { getSVGBlob } from '@/shared/utils/svgExporter';

import {
  BASE_COLORS,
  FAIRY_DIR,
  FAIRY_ROTATIONS,
  fairyFileName,
  fairyPiecesForSet,
  NEUTRAL_COLOR,
  neutralPiece,
  PIECE_TYPES,
  rotatedPiece
} from '../scripts/fairy-pieces.mjs';
import {
  captureConsole,
  deferred,
  restoreStubs,
  stubGlobal
} from './support/globals';

describe('requested piece artwork', () => {
  const STANDARD = ['K', 'Q', 'R', 'B', 'N', 'P'].flatMap((type) => [
    `w${type}`,
    `b${type}`
  ]);
  const keys = (request: Parameters<typeof requestedPieceMap>[0]) =>
    Object.keys(requestedPieceMap(request)).sort();
  const expected = (...extra: string[]) => [...STANDARD, ...extra].sort();
  const emptyBoard = () =>
    Array.from({ length: 8 }, () => Array<string>(8).fill(''));

  test('an empty request loads exactly the standard palette artwork', () => {
    assert.deepEqual(keys({}), expected());
  });

  test('imported positions add each used rotation and neutral symbol', () => {
    assert.deepEqual(
      keys({
        positions: [
          '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/8 b - - 12 34',
          '-B7/8/8/8/8/8/8/8 w - - 0 1'
        ]
      }),
      expected('nB', 'wB90', 'nR180', 'bQ270')
    );
  });

  test('diagram markers add only their used artwork', () => {
    assert.deepEqual(
      keys({ positions: 'C7/1x6/2-*2S5/3*3t4/4*1A3/5-*2d2/8/8 w - - 0 1' }),
      expected('wC', 'bX', 'nS', 'bT270', 'wA90', 'nD')
    );
  });

  test('the actual board stays authoritative while input is incomplete', () => {
    const board = parseFEN('-*3Q7/8/8/8/8/8/8/8 w - - 0 1');
    assert.deepEqual(keys({ board, positions: '-*' }), expected('nQ270'));
    assert.deepEqual(keys({ positions: '-*' }), expected());
  });

  test('the held piece loads without loading the rest of the catalogue', () => {
    const board = emptyBoard();
    board[0]![0] = 'n@WR';
    assert.deepEqual(
      keys({ board, selectedPiece: 'w@WR' }),
      expected('n@WR', 'w@WR')
    );
  });

  test('artwork identity ignores cell attributes and square order', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@WR~Royal';
    board[0]![1] = 'w@WR';
    assert.deepEqual(keys({ board }), expected('w@WR'));
    board[0]!.reverse();
    assert.deepEqual(keys({ board }), expected('w@WR'));
  });

  test('a walk without a Popeye glyph keeps its own turned piece as others join', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const alone = requestedPieceMap({ board })['w@B1'];
    assert.match(alone ?? '', /^w[KQRBNP](90|180|270)$/);
    board[0]![1] = 'b@B1';
    board[0]![2] = 'n@SK';
    board[0]![3] = 'w@B2';
    board[0]![4] = 'w@G';
    const map = requestedPieceMap({ board });
    assert.equal(map['w@B1'], alone);
    assert.equal(map['b@B1'], `b${alone!.slice(1)}`);
    const shapes = ['w@B1', 'n@SK', 'w@B2'].map((key) => map[key]!.slice(1));
    assert.equal(new Set(shapes).size, 3);
    assert.ok(!shapes.includes('Q180'));
  });

  test('selecting any walk leaves every piece on the board unchanged', () => {
    const board = emptyBoard();
    ['w@B1', 'n@SK', 'b@B2', 'w@WR', 'b@GL', 'w@KO'].forEach((cell, file) => {
      board[0]![file] = cell;
    });
    const before = requestedPieceMap({ board });
    const onBoard = Object.keys(before).filter((key) => key.includes('@'));
    assert.equal(onBoard.length, 6);
    const moved = FAIRY_WALKS.flatMap(({ code }) =>
      ['w', 'b', 'n'].flatMap((color) => {
        const after = requestedPieceMap({
          board,
          selectedPiece: `${color}@${code}`
        });
        return onBoard
          .filter((key) => after[key] !== before[key])
          .map((key) => `${color}@${code} moved ${key}`);
      })
    );
    assert.deepEqual(moved, []);
  });

  test('a selected walk takes a free shape and keeps it once placed', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const onBoard = requestedPieceMap({ board })['w@B1']!;
    const selected = requestedPieceMap({ board, selectedPiece: 'b@SK' })[
      'b@SK'
    ]!;
    assert.match(selected, /^b[KQRBNP](90|180|270)$/);
    assert.notEqual(selected.slice(1), onBoard.slice(1));
    board[0]![1] = 'b@SK';
    assert.equal(requestedPieceMap({ board })['b@SK'], selected);
    assert.equal(requestedPieceMap({ board })['w@B1'], onBoard);
  });

  test('selecting a walk already on the board reuses its shape', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const onBoard = requestedPieceMap({ board })['w@B1']!;
    const map = requestedPieceMap({ board, selectedPiece: 'b@B1' });
    assert.equal(map['b@B1'], `b${onBoard.slice(1)}`);
    assert.equal(map['w@B1'], onBoard);
    assert.equal(requestedPieceMap({ board })['w@B1'], onBoard);
  });

  test('a named piece yields its shape only to a piece whose shape is fixed', () => {
    const board = emptyBoard();
    board[0]![0] = 'w@B1';
    const own = requestedPieceMap({ board })['w@B1']!.slice(1);
    board[0]![1] = `b${own}`;
    const moved = requestedPieceMap({ board })['w@B1']!.slice(1);
    assert.notEqual(moved, own);
    board[0]![2] = 'n@SK';
    assert.equal(requestedPieceMap({ board })['w@B1'], `w${moved}`);
  });

  test('a newly placed walk takes a shape no piece on the board uses', () => {
    const shapes = ['K', 'Q', 'R', 'B', 'N', 'P'].flatMap((type) =>
      ['90', '180', '270'].map((turn) => `${type}${turn}`)
    );
    const board = emptyBoard();
    shapes
      .filter((shape) => shape !== 'P270')
      .forEach((shape, index) => {
        board[Math.floor(index / 8)]![index % 8] = `b${shape}`;
      });
    board[7]![7] = 'w@TH';
    assert.equal(requestedPieceMap({ board })['w@TH'], 'wP270');
  });
});

describe('piece image cache', () => {
  const VECTOR =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M0 0h45v45H0z"/></svg>';

  beforeEach(() => {
    stubGlobal('fetch', async () => new Response(VECTOR));
    stubGlobal('location', { href: 'https://pieces.test/' });
  });

  afterEach(restoreStubs);

  function images(failFirstDecode = false) {
    const created: FakeImage[] = [];
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      complete = false;
      naturalWidth = 0;
      naturalHeight = 0;
      private source = '';
      get src() {
        return this.source;
      }
      set src(value: string) {
        this.source = value;
        queueMicrotask(() => {
          if (failFirstDecode) {
            failFirstDecode = false;
            this.onerror?.();
          } else {
            this.complete = true;
            this.naturalWidth = this.naturalHeight = 45;
            this.onload?.();
          }
        });
      }
      constructor() {
        created.push(this);
      }
    }
    stubGlobal('Image', FakeImage);
    return created;
  }

  test('concurrent loaders share one image per source and publish only decoded images', async () => {
    const created = images();
    const pieces = { wK: '', bK: '' };
    const first = preloadPieceStyle('shared-test', pieces);
    const second = preloadPieceStyle('shared-test', pieces);
    assert.equal(created.length, 2);
    assert.deepEqual(getCachedPieceStyle('shared-test', pieces), {});
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a['wK'], b['wK']);
    assert.equal(a['bK'], b['bK']);
    assert.equal(getCachedPieceStyle('shared-test', pieces)?.['wK'], a['wK']);
    await preloadPieceStyle('shared-test', pieces);
    assert.equal(created.length, 2);
  });

  test('cancelling a consumer does not cancel shared artwork for another consumer', async () => {
    const created = images();
    const controller = new AbortController();
    const cancelled = preloadPieceStyle(
      'cancel-test',
      { wQ: '' },
      controller.signal
    );
    const active = preloadPieceStyle('cancel-test', { wQ: '' });
    controller.abort();
    assert.deepEqual(await cancelled, {});
    assert.ok((await active)['wQ']);
    const alreadyAborted = await preloadPieceStyle(
      'unused-test',
      { wK: '' },
      controller.signal
    );
    assert.deepEqual(alreadyAborted, {});
    assert.equal(created.length, 1);
  });

  test('failed artwork is retryable rather than permanently cached', async (context) => {
    const logged = captureConsole(context, 'error');
    const created = images(true);
    const first = preloadPieceStyle('retry-test', { wP: '' });
    assert.deepEqual(await first, {});
    assert.deepEqual(getCachedPieceStyle('retry-test', { wP: '' }), {});
    const retry = preloadPieceStyle('retry-test', { wP: '' });
    assert.equal(created.length, 2);
    assert.ok((await retry)['wP']);
    assert.deepEqual(logged(), [
      'Failed to load piece image: wP for style retry-test'
    ]);
  });

  test('style-independent named letters share their decoded image across sets', async () => {
    const created = images();
    const first = preloadPieceStyle('letters-a', { 'w@WR': '' });
    const second = preloadPieceStyle('letters-b', { 'w@WR': '' });
    assert.equal(created.length, 1);
    assert.equal((await first)['w@WR'], (await second)['w@WR']);
  });

  test('piece readiness includes fetching and retaining the original SVG', async (context) => {
    const created = images();
    const request = deferred<Response>();
    const fetch = context.mock.method(
      globalThis,
      'fetch',
      () => request.promise
    );
    const pending = preloadPieceStyle('source-ready-test', { wK: '' });
    const firstImage = created[0];
    assert.ok(firstImage);
    assert.equal(firstImage.src, '');
    assert.deepEqual(getCachedPieceStyle('source-ready-test', { wK: '' }), {});
    request.resolve(new Response(VECTOR));
    const loaded = await pending;
    const king = loaded['wK'];
    assert.ok(king);
    assert.equal(fetch.mock.calls.length, 1);
    assert.equal(
      king.src,
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VECTOR)}`
    );
    assert.equal(await fetchPieceSvgText(king.src), VECTOR);
    assert.equal(fetch.mock.calls.length, 1);
  });

  test('loaded pieces export offline even after their network text cache is evicted', async (context) => {
    images();
    const pieceImages = await preloadPieceStyle('offline-export-test', {
      wP: ''
    });
    for (let i = 0; i < 220; i++)
      await fetchPieceSvgText(`https://pieces.test/cache-fill-${i}.svg`);
    context.mock.method(globalThis, 'fetch', () =>
      assert.fail('loaded artwork must export without a network request')
    );
    const blob = await getSVGBlob({
      boardSize: 8,
      showCoords: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false,
      fen: '8/8/8/8/8/8/PP6/8 w - - 0 1',
      pieceImages
    });
    const svg = await blob.text();
    assert.equal(svg.match(/<symbol /g)?.length, 1);
    assert.equal(svg.match(/<use /g)?.length, 2);
    assert.doesNotMatch(svg, /<image/);
  });

  test('additional markers export as distinct embedded vectors without fetching artwork', async (context) => {
    images();
    context.mock.method(globalThis, 'fetch', () =>
      assert.fail('diagram marker artwork must be available offline')
    );
    const pieceImages = await loadExportPieces('cburnett', {
      wA90: '',
      nD: ''
    });
    assert.deepEqual(Object.keys(pieceImages).sort(), ['nD', 'wA90']);
    const blob = await getSVGBlob({
      boardSize: 8,
      showCoords: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false,
      fen: '*1A-D6/8/8/8/8/8/8/8 w - - 0 1',
      pieceImages
    });
    const svg = await blob.text();
    const pieces = [
      ...svg.matchAll(/<symbol id="([^"]+)"[^>]*>(.*?)<\/symbol>/gs)
    ];
    assert.equal(pieces.length, 2);
    const star = pieces.find((piece) => piece[2]!.includes('rotate(90'));
    const dame = pieces.find((piece) => piece[2]!.includes('<circle'));
    assert.ok(star && dame);
    assert.notEqual(star[1], dame[1]);
    assert.match(star[2]!, /<(?:path|polygon)/);
    assert.match(dame[2]!, /<linearGradient/);
    assert.deepEqual(
      [...svg.matchAll(/<use[^>]*href="#([^"]+)"/g)]
        .map((use) => use[1])
        .sort(),
      [star[1], dame[1]].sort()
    );
    assert.doesNotMatch(svg, /<image/);
  });

  test('invalid fetched artwork is not displayed or cached and can be retried', async (context) => {
    const logged = captureConsole(context, 'error');
    const created = images();
    const fetch = context.mock.method(
      globalThis,
      'fetch',
      async () => new Response('not an SVG')
    );
    assert.deepEqual(
      await preloadPieceStyle('invalid-source-test', { wQ: '' }),
      {}
    );
    const firstImage = created[0];
    assert.ok(firstImage);
    assert.equal(firstImage.src, '');
    assert.deepEqual(
      getCachedPieceStyle('invalid-source-test', { wQ: '' }),
      {}
    );
    fetch.mock.mockImplementation(async () => new Response(VECTOR));
    assert.ok(
      (await preloadPieceStyle('invalid-source-test', { wQ: '' }))['wQ']
    );
    assert.equal(fetch.mock.calls.length, 2);
    assert.deepEqual(logged(), [
      'Failed to load piece image: wQ for style invalid-source-test'
    ]);
  });

  test('inlined pieces are shown on the first render, before they decode', () => {
    images();
    const inline = `data:image/svg+xml,${encodeURIComponent(VECTOR)}`;
    inlinePieceSources([['/piece/inline-first-render/wK.svg', inline]]);
    const pieces = { wK: '', bK: '' };
    const shown = getDisplayablePieceStyle('inline-first-render', pieces);
    assert.deepEqual(Object.keys(shown), ['wK']);
    assert.equal(shown['wK']!.src, inline);
    assert.deepEqual(getCachedPieceStyle('inline-first-render', pieces), {});
  });

  test('export loading tries a piece again when the first round fails', async (context) => {
    const logged = captureConsole(context, 'error');
    images();
    let calls = 0;
    context.mock.method(globalThis, 'fetch', async () =>
      ++calls === 1 ? new Response('', { status: 404 }) : new Response(VECTOR)
    );
    const loaded = await loadExportPieces('export-second-round', { wR: '' });
    assert.ok(loaded['wR']);
    assert.equal(calls, 2);
    assert.deepEqual(logged(), [
      'Failed to load piece image: wR for style export-second-round'
    ]);
  });
});

describe('generated fairy pieces', () => {
  const PIECE_ROOT = join(import.meta.dirname, '..', 'public', 'piece');

  const FAIRY_ROOT = join(PIECE_ROOT, '..', FAIRY_DIR);

  const SETS = readdirSync(PIECE_ROOT).filter(
    (name) =>
      name !== FAIRY_DIR && statSync(join(PIECE_ROOT, name)).isDirectory()
  );

  const SAMPLE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect id="a" class="x" width="10" height="10"/></svg>';

  function embedded(svg: string): string[] {
    return [...svg.matchAll(/href="data:image\/svg\+xml;base64,([^"]+)"/g)].map(
      (match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8')
    );
  }

  describe('fairy piece builders', () => {
    test('a rotated piece embeds the original and rotates about the centre', () => {
      const svg = rotatedPiece(SAMPLE, 90);
      assert.match(
        svg,
        /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100"/
      );
      assert.match(svg, /transform="rotate\(90 50 50\)"/);
      assert.deepEqual(embedded(svg), [SAMPLE]);
    });

    test('a neutral piece clips the white half left and the black half right', () => {
      const svg = neutralPiece('<svg>W</svg>', '<svg>B</svg>');
      assert.deepEqual(embedded(svg), ['<svg>W</svg>', '<svg>B</svg>']);
      assert.match(
        svg,
        /<clipPath id="left"><rect width="50" height="100"\/><\/clipPath>/
      );
      assert.match(
        svg,
        /<clipPath id="right"><rect x="50" width="50" height="100"\/><\/clipPath>/
      );
      assert.doesNotMatch(svg, /rotate\(/);
    });

    test('embedding keeps each copy isolated so ids and classes cannot collide', () => {
      const svg = neutralPiece(SAMPLE, SAMPLE);
      assert.doesNotMatch(svg, /id="a"|class="x"/);
    });

    test('file names follow colour, piece and clockwise rotation', () => {
      assert.equal(fairyFileName('w', 'Q'), 'wQ.svg');
      assert.equal(fairyFileName('b', 'N', 90), 'bN90.svg');
      assert.equal(fairyFileName(NEUTRAL_COLOR, 'K', 180), 'nK180.svg');
    });
  });

  describe('generated fairy piece files', () => {
    const expectedNames = [
      ...PIECE_TYPES.flatMap((type) =>
        BASE_COLORS.flatMap((color) =>
          FAIRY_ROTATIONS.map((rotation) =>
            fairyFileName(color, type, rotation)
          )
        )
      ),
      ...PIECE_TYPES.flatMap((type) =>
        [0 as const, ...FAIRY_ROTATIONS].map((rotation) =>
          fairyFileName(NEUTRAL_COLOR, type, rotation)
        )
      )
    ];

    test('every set ships its 60 fairy variants in fairypiece/<set>', () => {
      assert.equal(expectedNames.length, 60);
      for (const set of SETS) {
        const files = new Set(readdirSync(join(FAIRY_ROOT, set)));
        for (const name of expectedNames) {
          assert.ok(files.has(name), `${FAIRY_DIR}/${set}/${name} is missing`);
        }
      }
    });

    test('every set directory holds nothing but its 12 base pieces', () => {
      for (const set of SETS) {
        const files = readdirSync(join(PIECE_ROOT, set));
        assert.equal(
          files.length,
          12,
          `${set} should only contain its twelve base pieces`
        );
      }
    });

    test('every file is up to date with its source pieces', () => {
      for (const set of SETS) {
        const setDir = join(PIECE_ROOT, set);
        const fairyDir = join(FAIRY_ROOT, set);
        const generated = fairyPiecesForSet((name: string) =>
          readFileSync(join(setDir, name), 'utf8')
        );
        for (const [name, svg] of generated) {
          assert.equal(
            readFileSync(join(fairyDir, name), 'utf8'),
            svg,
            `${FAIRY_DIR}/${set}/${name} is stale — run pnpm pieces:fairy`
          );
        }
      }
    });
  });
});
