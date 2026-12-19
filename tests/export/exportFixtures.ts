import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { after, before } from 'node:test';
import { boardOutlineWidth } from '@chessviewer-org/chess-viewer';

import { SVG_BOARD_PX } from '@/modules/export/render/svgExporter';

import { stubGlobal, stubProperty } from '@tests/support/globals';
import { serve, type TestServer } from '@tests/support/server';

export const VECTOR =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="45" height="45"><path d="M0 0h45v45H0z"/></svg>';

export class TestImage extends EventTarget {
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

export function readyImage(src: string, size = 1024) {
  const image = new TestImage();
  image.src = src;
  image.complete = true;
  image.naturalWidth = image.naturalHeight = size;
  return image;
}

export function resolutionRuntime(fail = false) {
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

interface Fill {
  color: string;
  operation: string;
  width: number;
  height: number;
}

export function canvasRuntime() {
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

export function renderConfig(pieceImages: Record<string, HTMLImageElement>) {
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

export const PUBLIC_DIR = join(process.cwd(), 'public');

export const PIECE_DIR = join(PUBLIC_DIR, 'piece');

export const SVG_TOTAL_PX =
  SVG_BOARD_PX + SVG_BOARD_PX * 0.05 + boardOutlineWidth(SVG_BOARD_PX) * 2;

export function physicalCm(boardCm: number): string {
  return `${Number((boardCm * (SVG_TOTAL_PX / SVG_BOARD_PX)).toFixed(2))}cm`;
}

export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PIECE_KEYS = [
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

export const serverUrl = () => server.url;

export function servePublicFiles() {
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
}

export function fakeImg(src: string, naturalWidth = 512): HTMLImageElement {
  return {
    complete: true,
    naturalWidth,
    naturalHeight: naturalWidth,
    src,
    currentSrc: src
  } as unknown as HTMLImageElement;
}

export function pieceImagesFor(set: string): Record<string, HTMLImageElement> {
  const out: Record<string, HTMLImageElement> = {};
  for (const key of PIECE_KEYS) {
    out[key] = fakeImg(`${server.url}/piece/${set}/${key}.svg`);
  }
  return out;
}

export function baseConfig(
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

export function collectIds(svg: string): string[] {
  return [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
}

export function collectHrefRefs(svg: string): string[] {
  return [...svg.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]!);
}

export function collectUrlRefs(svg: string): string[] {
  return [...svg.matchAll(/url\(#([^)\s]+)\)/g)].map((m) => m[1]!);
}

export function countMatches(svg: string, re: RegExp): number {
  return (svg.match(re) ?? []).length;
}

export function pieceCountInFen(fen: string): number {
  const boardPart = fen.split(' ')[0] ?? '';
  return (boardPart.match(/[a-zA-Z]/g) ?? []).length;
}
