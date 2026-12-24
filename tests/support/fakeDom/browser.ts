import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { memoryStorage } from '@tests/support/globals';

import { testDocument } from './document';
import { TestElement } from './element';
import { TestKeyboardEvent } from './keyboardEvent';
import { mediaFeatures, TestObserver, TestResizeObserver } from './layout';
import { TestCanvas, TestImage } from './media';
import { TestNode, TestText } from './node';

const testLocation = {
  origin: 'https://chessviewer.test',
  protocol: 'https:',
  host: 'chessviewer.test',
  hostname: 'chessviewer.test',
  pathname: '/',
  search: '',
  hash: '',
  get href() {
    return `${this.origin}${this.pathname}${this.search}${this.hash}`;
  },
  assign(url: string) {
    goTo(url);
  },
  replace(url: string) {
    goTo(url);
  },
  reload() {}
};

function goTo(url: string) {
  const next = new URL(url, testLocation.href);
  testLocation.pathname = next.pathname;
  testLocation.search = next.search;
  testLocation.hash = next.hash;
}

function changeHistory(
  type: 'pushState' | 'replaceState',
  state: unknown,
  url?: string
) {
  testHistory.state = state;
  if (url) goTo(url);
  testWindow.dispatchEvent(new Event(type));
}

const testHistory = {
  state: null as unknown,
  length: 1,
  pushState(state: unknown, _title: string, url?: string) {
    changeHistory('pushState', state, url);
  },
  replaceState(state: unknown, _title: string, url?: string) {
    changeHistory('replaceState', state, url);
  },
  back() {},
  forward() {},
  go() {}
};

export function visitPath(path: string) {
  goTo(path);
}

const PUBLIC_DIR = path.resolve('public');

const CONTENT_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.txt': 'text/plain'
};

export const remoteOrigins = new Map<
  string,
  (request: Request) => Response | Promise<Response>
>();

async function testFetch(
  input: string | URL | Request,
  init?: RequestInit
): Promise<Response> {
  const url = new URL(
    input instanceof Request ? input.url : String(input),
    testLocation.href
  );
  const remote = remoteOrigins.get(url.origin);
  if (remote)
    return remote(new Request(url, input instanceof Request ? input : init));
  if (url.origin !== testLocation.origin)
    throw new TypeError(`Network access is disabled in tests: ${url.href}`);
  const file = path.join(PUBLIC_DIR, decodeURIComponent(url.pathname));
  if (!file.startsWith(PUBLIC_DIR + path.sep))
    return new Response(null, { status: 404 });
  try {
    return new Response(await readFile(file), {
      headers: {
        'content-type':
          CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream'
      }
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

const testWindow = Object.assign(new EventTarget(), {
  document: testDocument,
  localStorage: memoryStorage(),
  sessionStorage: memoryStorage(),
  location: testLocation,
  history: testHistory,
  setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args),
  clearTimeout: (id?: Parameters<typeof clearTimeout>[0]) => clearTimeout(id),
  innerWidth: 1280,
  innerHeight: 800,
  devicePixelRatio: 1,
  matchMedia: (query: string) => ({
    matches: mediaFeatures.has(query),
    media: query,
    addEventListener() {},
    removeEventListener() {}
  }),
  getComputedStyle: (element: TestElement) =>
    new Proxy(element.style, {
      get: (style, key) =>
        typeof key === 'string' && !(key in style)
          ? ''
          : Reflect.get(style, key)
    }),
  requestAnimationFrame: (callback: FrameRequestCallback) =>
    setTimeout(() => callback(0), 0) as unknown as number,
  cancelAnimationFrame: (handle: number) => clearTimeout(handle),
  ResizeObserver: TestResizeObserver,
  scrollTo() {},
  scrollY: 0,
  scrollX: 0
});

export const clipboard = { text: '' };

Object.defineProperty(navigator, 'clipboard', {
  configurable: true,
  value: {
    writeText: (text: string) => {
      clipboard.text = text;
      return Promise.resolve();
    },
    readText: () => Promise.resolve(clipboard.text)
  }
});

const keepAliveInterval = globalThis.setInterval;

function pageInterval(...args: Parameters<typeof setInterval>) {
  return keepAliveInterval(...args).unref();
}

for (const [key, value] of Object.entries({
  window: testWindow,
  addEventListener: testWindow.addEventListener.bind(testWindow),
  removeEventListener: testWindow.removeEventListener.bind(testWindow),
  dispatchEvent: testWindow.dispatchEvent.bind(testWindow),
  setInterval: pageInterval,
  document: testDocument,
  location: testLocation,
  history: testHistory,
  localStorage: testWindow.localStorage,
  sessionStorage: testWindow.sessionStorage,
  matchMedia: testWindow.matchMedia,
  getComputedStyle: testWindow.getComputedStyle,
  requestAnimationFrame: testWindow.requestAnimationFrame,
  cancelAnimationFrame: testWindow.cancelAnimationFrame,
  ResizeObserver: TestResizeObserver,
  IntersectionObserver: TestObserver,
  MutationObserver: TestObserver,
  scrollTo: testWindow.scrollTo,
  fetch: testFetch,
  Node: TestNode,
  Text: TestText,
  Element: TestElement,
  HTMLElement: TestElement,
  KeyboardEvent: TestKeyboardEvent,
  HTMLAnchorElement: tagClass('a'),
  HTMLInputElement: tagClass('input'),
  HTMLTextAreaElement: tagClass('textarea'),
  HTMLSelectElement: tagClass('select'),
  NodeFilter: { SHOW_TEXT: 4 },
  Image: TestImage,
  HTMLCanvasElement: TestCanvas,
  HTMLImageElement: TestImage,
  SVGElement: TestElement
}))
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value
  });

function tagClass(localName: string) {
  return {
    [Symbol.hasInstance]: (value: unknown) =>
      value instanceof TestElement && value.localName === localName
  };
}
