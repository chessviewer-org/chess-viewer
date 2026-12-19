import { type ComponentType, createElement } from 'preact';

import { type DragApi, DragApiCtx } from '@/modules/board/drag/dragContext';

import { renderHookInside } from './dom';
import { memoryStorage } from './globals';

type Listener = (event: Event) => void;

export class FakeElement extends EventTarget {
  tagName = 'DIV';
  isContentEditable = false;
  clientWidth = 0;
  rect = { left: 0, top: 0, width: 0, height: 0 };
  captured = new Set<number>();
  children: FakeElement[] = [];
  style: { cssText: string } = { cssText: '' };
  attributes = new Map<string, string>();
  src = '';
  draggable = true;
  dialogAncestor = false;
  focused: unknown[] = [];
  dataset: Record<string, string> = {};
  animations: { keyframes: unknown; options: unknown; cancelled: boolean }[] =
    [];
  nested = new Map<string, FakeElement>();

  getBoundingClientRect() {
    return this.rect;
  }
  setPointerCapture(id: number) {
    this.captured.add(id);
  }
  hasPointerCapture(id: number) {
    return this.captured.has(id);
  }
  releasePointerCapture(id: number) {
    this.captured.delete(id);
  }
  closest(_selector: string) {
    return this.dialogAncestor ? this : null;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  remove() {
    this.children.length = 0;
  }
  appendChild(child: FakeElement) {
    this.children.push(child);
  }
  focus(options: unknown) {
    this.focused.push(options);
  }
  animate(keyframes: unknown, options: unknown) {
    const record = { keyframes, options, cancelled: false };
    this.animations.push(record);
    return {
      cancel: () => {
        record.cancelled = true;
      }
    };
  }
  querySelector(selector: string) {
    return this.nested.get(selector) ?? null;
  }
  getClientRects() {
    return this.rect.width ? [this.rect] : [];
  }
  contains(other: unknown) {
    return other === this || this.children.includes(other as FakeElement);
  }
}

export class FakeWindow {
  readonly listeners = new Map<string, Map<Listener, boolean>>();
  readonly localStorage = memoryStorage();
  readonly location = {
    origin: 'https://chessviewer.test',
    pathname: '/editor'
  };
  devicePixelRatio = 1;
  reduceMotion = false;

  addEventListener(
    type: string,
    listener: Listener,
    options?: boolean | { once?: boolean }
  ) {
    const bucket = this.listeners.get(type) ?? new Map<Listener, boolean>();
    this.listeners.set(type, bucket);
    bucket.set(listener, typeof options === 'object' && !!options.once);
  }
  removeEventListener(type: string, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }
  dispatchEvent(event: Event) {
    const bucket = this.listeners.get(event.type);
    if (!bucket) return true;
    for (const [listener, once] of [...bucket]) {
      if (!bucket.has(listener)) continue;
      if (once) bucket.delete(listener);
      listener(event);
    }
    return !event.defaultPrevented;
  }
  matchMedia() {
    return { matches: this.reduceMotion };
  }
  setTimeout(...args: Parameters<typeof setTimeout>) {
    return globalThis.setTimeout(...args);
  }
  clearTimeout(id: Parameters<typeof clearTimeout>[0]) {
    globalThis.clearTimeout(id);
  }
  listenerCount(type: string) {
    return this.listeners.get(type)?.size ?? 0;
  }
}

export const fakeWindow = new FakeWindow();

export const fakeDocument = {
  activeElement: null as unknown,
  visibilityState: 'visible',
  addEventListener() {},
  removeEventListener() {},
  body: new FakeElement(),
  panels: new Map<string, FakeElement>(),
  selectors: new Map<string, FakeElement | FakeElement[]>(),
  getElementById(id: string) {
    return this.panels.get(id) ?? null;
  },
  querySelector(selector: string) {
    const found = this.selectors.get(selector);
    return Array.isArray(found) ? (found[0] ?? null) : (found ?? null);
  },
  querySelectorAll(selector: string) {
    const found = this.selectors.get(selector);
    return Array.isArray(found) ? found : found ? [found] : [];
  },
  createElement() {
    return new FakeElement();
  }
};

export function resetFakeDom() {
  fakeWindow.localStorage.clear();
  fakeWindow.listeners.clear();
  fakeWindow.reduceMotion = false;
  fakeWindow.devicePixelRatio = 1;
  fakeDocument.activeElement = null;
  fakeDocument.panels.clear();
  fakeDocument.selectors.clear();
}

export function fire(
  target: Pick<EventTarget, 'dispatchEvent'>,
  type: string,
  props: Record<string, unknown> = {}
) {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(props))
    Object.defineProperty(event, key, { value, configurable: true });
  target.dispatchEvent(event);
  return event;
}

const globals: Record<string, unknown> = {
  window: fakeWindow,
  document: fakeDocument,
  localStorage: fakeWindow.localStorage,
  HTMLElement: FakeElement,
  requestAnimationFrame: (callback: () => void) => {
    queueMicrotask(callback);
    return 1;
  },
  cancelAnimationFrame: () => undefined
};
for (const [key, value] of Object.entries(globals))
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value
  });

export function renderUnder<R>(api: DragApi, hook: () => R) {
  return renderHookInside(
    (probe, value: DragApi) =>
      createElement(
        DragApiCtx.Provider as unknown as ComponentType<{ value: DragApi }>,
        { value },
        probe
      ),
    hook,
    api
  );
}
