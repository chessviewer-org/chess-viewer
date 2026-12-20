import { HTML_NAMESPACE } from './constants';
import { type TestDocument, testDocument } from './document';
import { TestElement } from './element';

export class TestImage extends TestElement {
  naturalWidth = 0;
  naturalHeight = 0;
  complete = false;
  onload: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor() {
    super('img', HTML_NAMESPACE, testDocument);
  }

  get src() {
    return this.getAttribute('src') ?? '';
  }

  set src(value: string) {
    this.setAttribute('src', value);
    setTimeout(() => {
      this.complete = true;
      this.naturalWidth = 1;
      this.naturalHeight = 1;
      const event = new Event('load');
      this.onload?.(event);
      this.dispatchEvent(event);
    }, 0);
  }

  decode() {
    return Promise.resolve();
  }
}

const PNG_PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

function canvasContext(canvas: TestCanvas) {
  const state: Record<string | symbol, unknown> = {
    canvas,
    measureText: (text: string) => ({
      width: text.length * 6,
      actualBoundingBoxAscent: 8,
      actualBoundingBoxDescent: 2
    }),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4)
    }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({ setTransform() {} }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    isPointInPath: () => false
  };
  return new Proxy(state, {
    get: (target, key) => {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        canvas.calls.push([String(key), ...args]);
      };
    },
    set: (target, key, value) => {
      target[key] = value;
      return true;
    }
  });
}

export class TestCanvas extends TestElement {
  width = 300;
  height = 150;
  readonly calls: unknown[][] = [];
  private context: ReturnType<typeof canvasContext> | null = null;

  constructor(ownerDocument: TestDocument) {
    super('canvas', HTML_NAMESPACE, ownerDocument);
  }

  override getContext() {
    this.context ??= canvasContext(this);
    return this.context as unknown as null;
  }

  override toDataURL(type = 'image/png') {
    return `data:${type};base64,`;
  }

  toBlob(callback: (blob: Blob) => void, type = 'image/png') {
    const bytes =
      type === 'image/png' ? PNG_PIXEL : `${this.width}x${this.height}`;
    setTimeout(() => callback(new Blob([bytes], { type })), 0);
  }
}
