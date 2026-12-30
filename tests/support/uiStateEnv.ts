import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import { memoryStorage } from './globals';

interface Registration {
  type: string;
  listener: EventListenerOrEventListenerObject;
  capture: boolean;
}

const captureOf = (options?: boolean | AddEventListenerOptions): boolean =>
  typeof options === 'boolean' ? options : (options?.capture ?? false);

export class TrackedTarget extends EventTarget {
  readonly registrations: Registration[] = [];

  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions
  ): void {
    if (!listener) return;
    const capture = captureOf(options);
    const known = this.registrations.some(
      (entry) =>
        entry.type === type &&
        entry.listener === listener &&
        entry.capture === capture
    );
    if (!known) this.registrations.push({ type, listener, capture });
    super.addEventListener(type, listener, options);
  }

  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions
  ): void {
    if (!listener) return;
    const capture = captureOf(options);
    const index = this.registrations.findIndex(
      (entry) =>
        entry.type === type &&
        entry.listener === listener &&
        entry.capture === capture
    );
    if (index >= 0) this.registrations.splice(index, 1);
    super.removeEventListener(type, listener, options);
  }

  activeListeners(): string[] {
    return this.registrations
      .map((entry) => (entry.capture ? `${entry.type}:capture` : entry.type))
      .sort();
  }

  clearListeners(keep: readonly string[]): void {
    for (const entry of [...this.registrations])
      if (!keep.includes(entry.type))
        this.removeEventListener(entry.type, entry.listener, entry.capture);
  }
}

export class FakeElement extends TrackedTarget {
  readonly attributes = new Map<string, string>();
  readonly classNames = new Set<string>();
  readonly styleValues = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  readonly children: FakeElement[] = [];
  readonly scrollIntoViewCalls: unknown[] = [];
  readonly isContentEditable = false;
  rect = { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
  offsetWidth = 0;
  offsetHeight = 0;
  clientWidth = 0;
  focusCalls = 0;
  clickCalls = 0;
  readonly tagName: string;

  readonly classList = {
    add: (name: string) => {
      this.classNames.add(name);
    },
    remove: (name: string) => {
      this.classNames.delete(name);
    },
    contains: (name: string) => this.classNames.has(name)
  };

  readonly style = {
    position: '',
    top: '',
    left: '',
    right: '',
    overflow: '',
    scrollbarGutter: '',
    setProperty: (name: string, value: string) => {
      this.styleValues.set(name, value);
    },
    removeProperty: (name: string) => {
      this.styleValues.delete(name);
    },
    getPropertyValue: (name: string) => this.styleValues.get(name) ?? ''
  };

  constructor(tagName: string, attributes: Record<string, string> = {}) {
    super();
    this.tagName = tagName.toUpperCase();
    for (const [name, value] of Object.entries(attributes))
      this.attributes.set(name, value);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  append(child: FakeElement): void {
    this.children.push(child);
  }

  contains(node: unknown): boolean {
    return node === this || this.children.some((child) => child.contains(node));
  }

  focus(): void {
    this.focusCalls++;
    fakeDocument.activeElement = this;
  }

  click(): void {
    this.clickCalls++;
  }

  scrollIntoView(options: unknown): void {
    this.scrollIntoViewCalls.push(options);
  }

  getBoundingClientRect() {
    return this.rect;
  }

  closest(): null {
    return null;
  }

  matches(): boolean {
    return false;
  }

  querySelectorAll(selector: string): FakeElement[] {
    const attribute = /^\[([\w-]+)="(.*)"\]$/.exec(selector);
    const matches = (element: FakeElement) =>
      attribute
        ? element.attributes.get(attribute[1] ?? '') === attribute[2]
        : element.tagName === selector.toUpperCase();
    return this.children.flatMap((child) => [
      ...(matches(child) ? [child] : []),
      ...child.querySelectorAll(selector)
    ]);
  }

  querySelector(selector: string): FakeElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  reset(): void {
    this.attributes.clear();
    this.classNames.clear();
    this.styleValues.clear();
    this.children.length = 0;
    this.scrollIntoViewCalls.length = 0;
    for (const key of Object.keys(this.dataset)) delete this.dataset[key];
    this.style.position = '';
    this.style.top = '';
    this.style.left = '';
    this.style.right = '';
    this.style.overflow = '';
    this.style.scrollbarGutter = '';
    this.clientWidth = 0;
    this.focusCalls = 0;
    this.clickCalls = 0;
    this.clearListeners([]);
  }
}

interface MediaEntry {
  matches: boolean;
  listeners: Set<(event: Event) => void>;
}

class MediaController {
  private readonly entries = new Map<string, MediaEntry>();

  private entry(query: string): MediaEntry {
    let entry = this.entries.get(query);
    if (!entry)
      this.entries.set(
        query,
        (entry = { matches: false, listeners: new Set() })
      );
    return entry;
  }

  query(query: string) {
    const entry = this.entry(query);
    return {
      media: query,
      get matches() {
        return entry.matches;
      },
      addEventListener: (type: string, listener: (event: Event) => void) => {
        if (type === 'change') entry.listeners.add(listener);
      },
      removeEventListener: (type: string, listener: (event: Event) => void) => {
        if (type === 'change') entry.listeners.delete(listener);
      }
    };
  }

  set(query: string, matches: boolean): void {
    const entry = this.entry(query);
    entry.matches = matches;
    for (const listener of [...entry.listeners]) listener(new Event('change'));
  }

  listenerCount(query: string): number {
    return this.entry(query).listeners.size;
  }

  reset(): void {
    this.entries.clear();
  }
}

export const media = new MediaController();

export const fakeDocument = Object.assign(new TrackedTarget(), {
  documentElement: new FakeElement('html'),
  body: new FakeElement('body'),
  activeElement: null as FakeElement | null,
  visibilityState: 'visible'
});

export const storage = memoryStorage();

export const fakeWindow = Object.assign(new TrackedTarget(), {
  localStorage: storage,
  innerWidth: 1024,
  innerHeight: 768,
  scrollY: 0,
  scrollToCalls: [] as unknown[][],
  matchMedia: (query: string) => media.query(query),
  scrollTo: (...args: unknown[]) => {
    fakeWindow.scrollToCalls.push(args);
  },
  setTimeout: (...args: Parameters<typeof setTimeout>) =>
    globalThis.setTimeout(...args),
  clearTimeout: (id: Parameters<typeof clearTimeout>[0]) =>
    globalThis.clearTimeout(id)
});

for (const [key, value] of Object.entries({
  window: fakeWindow,
  document: fakeDocument,
  localStorage: storage,
  HTMLElement: FakeElement
}))
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value
  });

export function resetEnv(): void {
  storage.clear();
  media.reset();
  fakeWindow.clearListeners([]);
  fakeDocument.clearListeners([]);
  fakeDocument.documentElement.reset();
  fakeDocument.body.reset();
  fakeDocument.activeElement = null;
  fakeDocument.visibilityState = 'visible';
  fakeWindow.innerWidth = 1024;
  fakeWindow.innerHeight = 768;
  fakeWindow.scrollY = 0;
  fakeWindow.scrollToCalls.length = 0;
}

export function keyEvent(
  key: string,
  init: Partial<{
    type: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    isComposing: boolean;
    repeat: boolean;
    target: unknown;
  }> = {}
): Event {
  const { type = 'keydown', target, ...modifiers } = init;
  const event = Object.assign(
    new Event(type, { cancelable: true, bubbles: true }),
    {
      key,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      altKey: false,
      isComposing: false,
      repeat: false,
      ...modifiers
    }
  );
  if (target !== undefined)
    Object.defineProperty(event, 'target', { value: target });
  return event;
}

export const asElement = <T extends HTMLElement>(element: FakeElement): T =>
  element as unknown as T;

export const refTo = <T extends HTMLElement>(
  element: FakeElement | null
): { current: T | null } => ({
  current: element === null ? null : asElement<T>(element)
});

export const reactKeyEvent = (
  key: string,
  init: Parameters<typeof keyEvent>[1] = {}
) => keyEvent(key, init) as unknown as ReactKeyboardEvent;
