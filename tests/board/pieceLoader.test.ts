import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  getCachedPieceStyle,
  getDisplayablePieceStyle,
  loadExportPieces,
  preloadPieceStyle
} from '@/lib/pieces/pieceLoader';
import { piecePath } from '@/lib/pieces/piecePath';

import {
  captureConsole,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M0 0h9v9z"/></svg>';

let created: TestImage[] = [];
let failures = 0;

class TestImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private address = '';
  constructor() {
    created.push(this);
  }
  get src() {
    return this.address;
  }
  set src(value: string) {
    this.address = value;
    const fails = failures > 0;
    if (fails) failures--;
    queueMicrotask(() => (fails ? this.onerror?.() : this.onload?.()));
  }
}

const KING = { wK: 'wK' };
const loaded = (style: string) => Object.keys(getCachedPieceStyle(style, KING));

describe('piece images', () => {
  beforeEach(() => {
    created = [];
    failures = 0;
    stubGlobal('location', { href: 'https://test.local/' });
    stubGlobal('Image', TestImage);
    stubGlobal('fetch', async () => new Response(SVG));
  });
  afterEach(restoreStubs);

  test('each kind of piece has its own address', () => {
    assert.equal(piecePath('cburnett', 'wK'), '/piece/cburnett/wK.svg');
    assert.match(
      piecePath('cburnett', 'wQ180'),
      /^\/[\w-]+\/cburnett\/wQ180\.svg$/
    );
    const letters = piecePath('cburnett', 'w@NA');
    assert.match(letters, /^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
    assert.equal(piecePath('merida', 'w@NA'), letters);
    assert.notEqual(piecePath('merida', 'b@NA'), letters);
  });

  test('one image serves requests made together and later', async () => {
    const [first, second] = await Promise.all([
      preloadPieceStyle('together', KING),
      preloadPieceStyle('together', KING)
    ]);
    const third = await preloadPieceStyle('together', KING);
    assert.equal(created.length, 1);
    assert.equal(first['wK'], second['wK']);
    assert.equal(first['wK'], third['wK']);
    assert.match(created[0]!.src, /^data:image\/svg\+xml/);
    assert.deepEqual(loaded('together'), ['wK']);
    assert.equal(getDisplayablePieceStyle('together', KING)['wK'], first['wK']);
  });

  test('a piece not loaded yet is neither cached nor shown', async () => {
    assert.deepEqual(getDisplayablePieceStyle('later', KING), {});
    assert.deepEqual(loaded('later'), []);
    await preloadPieceStyle('later', KING);
    assert.equal(created.length, 1);
  });

  test('an export tries a failed piece twice, never a third time', async (t) => {
    const errors = captureConsole(t, 'error');
    failures = 1;
    assert.deepEqual(Object.keys(await loadExportPieces('once', KING)), ['wK']);
    assert.equal(created.length, 2);
    created = [];
    failures = 9;
    assert.deepEqual(await loadExportPieces('never', KING), {});
    assert.equal(created.length, 2);
    assert.equal(errors().length, 3);
    assert.match(errors()[0]!, /Failed to load piece image: wK for style once/);
  });

  test('a file that is not a drawing or not there is a failure', async (t) => {
    const errors = captureConsole(t, 'error');
    stubGlobal('fetch', async () => new Response('<html></html>'));
    assert.deepEqual(await preloadPieceStyle('page', KING), {});
    stubGlobal('fetch', async () => new Response('', { status: 404 }));
    assert.deepEqual(await preloadPieceStyle('missing', KING), {});
    assert.ok(errors().length >= 2);
    assert.deepEqual([loaded('page'), loaded('missing')], [[], []]);
  });

  test('a cancelled request returns nothing', async () => {
    const before = AbortSignal.abort();
    assert.deepEqual(await preloadPieceStyle('cancelled', KING, before), {});
    assert.equal(created.length, 0);
    const controller = new AbortController();
    const pending = preloadPieceStyle('cancelled', KING, controller.signal);
    controller.abort();
    assert.deepEqual(await pending, {});
    assert.equal(created.length, 1);
  });

  test('the newest 216 images are kept', async () => {
    const styles = Array.from({ length: 217 }, (_, index) => `style${index}`);
    for (const style of styles) await preloadPieceStyle(style, KING);
    assert.deepEqual(
      styles.filter((style) => loaded(style).length === 0),
      ['style0']
    );
  });
});
