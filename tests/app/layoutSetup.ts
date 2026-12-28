import assert from 'node:assert/strict';
import { afterEach, beforeEach } from 'node:test';

import { actSync } from '@tests/support/dom';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';
import { FakeElement, fakeWindow, resetEnv } from '@tests/support/uiStateEnv';

export class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observed: unknown[] = [];
  disconnected = false;
  private readonly callback: (entries: unknown[]) => void;

  constructor(callback: (entries: unknown[]) => void) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(element: unknown): void {
    this.observed.push(element);
  }

  disconnect(): void {
    this.disconnected = true;
  }

  resize(width: number): void {
    actSync(() => this.callback([{ contentRect: { width } }]));
  }
}

export function onlyObserver(): FakeResizeObserver {
  assert.equal(FakeResizeObserver.instances.length, 1);
  return FakeResizeObserver.instances[0] as FakeResizeObserver;
}

export const page = { pathname: '/', search: '', hash: '' };

export let navigations: string[] = [];

export function visit(type: 'pushState' | 'replaceState', url: string): void {
  const next = new URL(url, 'https://chessviewer.test');
  page.pathname = next.pathname;
  page.search = next.search;
  page.hash = next.hash;
  navigations.push(`${type} ${url}`);
  fakeWindow.dispatchEvent(new Event('popstate'));
}

beforeEach(() => {
  resetEnv();
  Object.assign(page, { pathname: '/', search: '', hash: '' });
  navigations = [];
  FakeResizeObserver.instances = [];
  const history = {
    pushState: (_state: unknown, _title: string, url: string) =>
      visit('pushState', url),
    replaceState: (_state: unknown, _title: string, url: string) =>
      visit('replaceState', url)
  };
  stubGlobal('ResizeObserver', FakeResizeObserver);
  stubGlobal('Element', FakeElement);
  stubGlobal('Node', FakeElement);
  stubGlobal('location', page);
  stubGlobal('history', history);
  stubProperty(fakeWindow, 'location', page as never);
  stubProperty(fakeWindow, 'history', history as never);
});

afterEach(restoreStubs);

export function sizedElement(width: number): FakeElement {
  const element = new FakeElement('div');
  element.rect = { ...element.rect, width };
  return element;
}
