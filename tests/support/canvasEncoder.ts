import assert from 'node:assert/strict';

import type { ExportConfig } from '@/modules/export/render/canvasExporter';

import { stubProperty } from './globals';

import './domEnvironment';

type Encoder = (
  done: (blob: Blob | null) => void,
  type: string,
  quality: number
) => void;

export const rasterConfig: ExportConfig = {
  boardSize: 4,
  showCoords: false,
  exportQuality: 1,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  lightSquare: '#ffffff',
  darkSquare: '#000000',
  pieceImages: { wK: new Image(), bK: new Image() },
  flipped: false
};

let canvases: HTMLCanvasElement[] = [];

export function resetCanvases() {
  canvases = [];
  for (const image of Object.values(rasterConfig.pieceImages))
    Object.assign(image, {
      complete: true,
      naturalWidth: 4096,
      naturalHeight: 4096
    });
}

export function encodeWith(encoder: Encoder) {
  const create = document.createElement.bind(document);
  stubProperty(document, 'createElement', (tag: string) => {
    const element = create(tag);
    if (tag === 'canvas') {
      Object.assign(element, { toBlob: encoder });
      canvases.push(element as HTMLCanvasElement);
    }
    return element;
  });
}

export const canvasCount = () => canvases.length;

export function assertCanvasesReleased() {
  assert.ok(canvases.length > 0);
  assert.deepEqual(
    canvases.map(({ width, height }) => [width, height]),
    canvases.map(() => [0, 0])
  );
}
