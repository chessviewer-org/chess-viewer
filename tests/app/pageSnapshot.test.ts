import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  restoreSnapshot,
  snapshotOnHide,
  snapshotPanels
} from '@/app/snapshot/pageSnapshot';
import { serialize } from '@/app/snapshot/snapshotDom';
import { inlineDocumentPieces } from '@/app/snapshot/snapshotPieces';
import { inlinedPieceSources } from '@/lib/pieces/pieceSources';
import { SNAPSHOT_KEY, stateFingerprint } from '@/lib/utils/stateFingerprint';

import { settle } from '@tests/support/appHarness';
import { layout, visitPath } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

type Snapshot = Record<string, unknown> & { html: string };
type Observer = (list: { getEntries: () => { name: string }[] }) => void;

let observers: Observer[] = [];
let root: HTMLElement;

function add<T extends HTMLElement>(
  parent: Element,
  tag: string,
  attributes: Record<string, string> = {},
  text = ''
): T {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value);
  if (text) element.textContent = text;
  return parent.appendChild(element) as T;
}

const saved = (storage: Storage) => {
  const json = storage.getItem(SNAPSHOT_KEY);
  return json === null ? null : (JSON.parse(json) as Snapshot);
};

function hide() {
  stubProperty(document, 'visibilityState', 'hidden');
  document.dispatchEvent(new Event('visibilitychange'));
}

function changeStorage(key: string) {
  const event = new Event('storage');
  Object.assign(event, { key, storageArea: localStorage });
  window.dispatchEvent(event);
}

describe('reload snapshot', () => {
  beforeEach(() => {
    observers = [];
    localStorage.clear();
    sessionStorage.clear();
    visitPath('/docs?section=fen');
    stubGlobal(
      'PerformanceObserver',
      class {
        constructor(callback: Observer) {
          observers.push(callback);
        }
        observe() {}
      }
    );
    root = add(document.body, 'div', { id: 'root' });
    add(document.head, 'script', { type: 'module', src: '/static/js/app.js' });
  });

  afterEach(() => {
    restoreStubs();
    root.remove();
    for (const child of [...document.head.childNodes]) child.remove();
  });

  test('stores the page, its build and its state when the page is hidden', () => {
    add(root, 'p', {}, 'Tom & Ann');
    add(document.head, 'link', {
      rel: 'stylesheet',
      href: 'https://chessviewer.test/static/css/app-1.css'
    });
    add(document.head, 'link', {
      rel: 'stylesheet',
      href: 'https://evil.test/static/css/app-1.css'
    });
    localStorage.setItem('chess-fen', '"x"');
    const state = stateFingerprint();
    snapshotOnHide(root);
    hide();
    const expected = {
      build: '/static/js/app.js',
      state,
      path: '/docs?section=fen',
      stylesheets: ['/static/css/app-1.css'],
      panels: [],
      html: '<p>Tom &amp; Ann</p>',
      pieces: {}
    };
    assert.deepEqual(saved(sessionStorage), expected);
    assert.deepEqual(saved(localStorage), expected);
  });

  test('removes an old snapshot when the page cannot be restored', () => {
    add(root, 'p', {}, 'Text');
    snapshotOnHide(root);
    hide();
    assert.equal(saved(sessionStorage)?.html, '<p>Text</p>');
    document.head.querySelector('script')!.remove();
    hide();
    assert.equal(saved(sessionStorage), null);
    assert.equal(saved(localStorage), null);
  });

  test('drops the snapshot after another tab changed the saved data', () => {
    snapshotOnHide(root);
    changeStorage(SNAPSHOT_KEY);
    hide();
    assert.notEqual(saved(sessionStorage), null);
    changeStorage('chess-fen');
    hide();
    assert.equal(saved(sessionStorage), null);
  });

  test('never keeps a page written in the language left behind', () => {
    add(root, 'p', {}, 'Text');
    snapshotOnHide(root);
    localStorage.setItem('cv_language', 'az');
    hide();
    assert.equal(saved(sessionStorage), null);
    document.documentElement.lang = 'az';
    hide();
    document.documentElement.lang = '';
    assert.equal(saved(sessionStorage)?.html, '<p>Text</p>');
  });

  test('keeps a large page in its tab and refuses a huge one', () => {
    const text = add(root, 'p', {}, 'x'.repeat(600_000));
    snapshotOnHide(root);
    hide();
    assert.equal(saved(sessionStorage)?.html.length, 600_007);
    assert.equal(saved(localStorage), null);
    text.textContent = 'x'.repeat(2_000_001);
    hide();
    assert.equal(saved(sessionStorage), null);
  });

  test('stores exactly up to its two limits', () => {
    const text = add(root, 'p', {}, '');
    snapshotOnHide(root);
    hide();
    const frame = sessionStorage.getItem(SNAPSHOT_KEY)!.length;
    const kept = (length: number) => {
      text.textContent = 'x'.repeat(length - frame);
      hide();
      return [sessionStorage, localStorage].map(
        (storage) => storage.getItem(SNAPSHOT_KEY)?.length ?? null
      );
    };
    assert.deepEqual(kept(512_000), [512_000, 512_000]);
    assert.deepEqual(kept(512_001), [512_001, null]);
    assert.deepEqual(kept(2_000_000), [2_000_000, null]);
    assert.deepEqual(kept(2_000_001), [null, null]);
  });

  test('is also stored when the page is left without being hidden first', () => {
    add(root, 'p', {}, 'Text');
    snapshotOnHide(root);
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(saved(sessionStorage)?.html, '<p>Text</p>');
  });

  test('a tab without room keeps no copy anywhere', (t) => {
    add(root, 'p', {}, 'Text');
    snapshotOnHide(root);
    hide();
    assert.equal(saved(localStorage)?.html, '<p>Text</p>');
    t.mock.method(sessionStorage, 'setItem', () => {
      throw new DOMException('', 'QuotaExceededError');
    });
    hide();
    assert.equal(saved(sessionStorage), null);
    assert.equal(saved(localStorage), null);
  });

  test('restores the server-provided markup once', () => {
    add(root, 'p', {}, 'Old');
    assert.equal(restoreSnapshot(root), false);
    assert.deepEqual(snapshotPanels(), ['']);
    const stored = add(document.body, 'div', {
      id: 'root-snapshot',
      'data-panels': 'stockfish,changelog'
    });
    assert.deepEqual(snapshotPanels(), ['stockfish', 'changelog']);
    add(stored, 'p', {}, 'Restored');
    assert.equal(restoreSnapshot(root), true);
    assert.equal(root.textContent, 'Restored');
    assert.equal(document.getElementById('root-snapshot'), null);
  });

  test('keeps the page as tall as it was until the restored markup is laid out', () => {
    const { body, documentElement } = document;
    documentElement.classList.add('prerender-restored');
    add(add(body, 'div', { id: 'root-snapshot' }), 'p', {}, 'Restored');
    stubProperty(documentElement, 'scrollHeight', 1246);
    const measured: unknown[] = [];
    stubProperty(body, 'getBoundingClientRect', () =>
      measured.push([
        body.style.getPropertyValue('min-height'),
        root.textContent,
        document.getElementById('root-snapshot'),
        documentElement.classList.contains('prerender-restored')
      ])
    );
    restoreSnapshot(root);
    assert.deepEqual(measured, [['1246px', 'Restored', null, false]]);
    assert.equal(body.style.getPropertyValue('min-height'), '');
  });
});

describe('snapshot markup', () => {
  beforeEach(() => {
    root = add(document.body, 'div');
  });
  afterEach(() => {
    root.remove();
  });

  test('keeps what the user typed, ticked and chose', () => {
    add<HTMLInputElement>(root, 'input').value = 'e4';
    add<HTMLInputElement>(root, 'input', { type: 'password' }).value = 'secret';
    add<HTMLInputElement>(root, 'input', { type: 'checkbox' }).checked = true;
    add<HTMLInputElement>(root, 'input', {
      type: 'radio',
      checked: ''
    }).checked = false;
    add<HTMLTextAreaElement>(root, 'textarea').value = 'a < b';
    assert.equal(
      serialize(root).html,
      '<input value="e4">' +
        '<input type="password">' +
        '<input type="checkbox" checked="">' +
        '<input type="radio">' +
        '<textarea>a &lt; b</textarea>'
    );
  });

  test('drops movement overlays and transient regions', () => {
    add(root, 'i', { 'data-move-animation': '' });
    add(add(root, 'section', { 'data-overlay': '' }), 'p', {}, 'Dialog');
    add(root, 'b', { 'data-animating': 'true' });
    add(root, 'u', { 'data-analysis-entering': '' });
    add(root, 'em', {
      'data-analysis-closing': 'true',
      'data-closing': 'true'
    });
    add(root, 'div', { role: 'region', 'aria-live': 'polite' }, 'Saved');
    assert.equal(
      serialize(root).html,
      '<b data-animating="false"></b><u></u><em></em>' +
        '<div role="region" aria-live="polite"></div>'
    );
    assert.equal(root.children.length, 6);
  });

  test('separates neighbouring text nodes so hydration finds both', () => {
    const line = add(root, 'p');
    line.appendChild(document.createTextNode('1'));
    line.appendChild(document.createTextNode('.'));
    assert.equal(serialize(root).html, '<p>1<!---->.</p>');
  });

  test('paints canvases in view as backgrounds', () => {
    const shown = add<HTMLCanvasElement>(root, 'canvas');
    layout(shown, { top: 10, left: 0, width: 50, height: 50 });
    const below = add<HTMLCanvasElement>(root, 'canvas');
    layout(below, { top: 5000, left: 0, width: 50, height: 50 });
    const empty = add<HTMLCanvasElement>(root, 'canvas');
    empty.width = 0;
    assert.equal(
      serialize(root).html,
      '<canvas style="background: url(&quot;data:image/png;base64,&quot;) center / 100% 100%"></canvas>' +
        '<canvas></canvas><canvas></canvas>'
    );
  });

  test('embeds the artwork of pieces the page loaded', async () => {
    const path = '/piece/cburnett/wK.svg';
    stubGlobal(
      'PerformanceObserver',
      class {
        constructor(callback: Observer) {
          observers = [callback];
        }
        observe() {}
      }
    );
    snapshotOnHide(root);
    observers[0]!({
      getEntries: () => [
        { name: `https://chessviewer.test${path}` },
        { name: `https://evil.test/piece/cburnett/wQ.svg` },
        { name: 'https://chessviewer.test/logo.svg' }
      ]
    });
    await settle(50);
    add(root, 'img', { src: path });
    add(root, 'img', { src: '/logo.svg' });
    const { html, pieces } = serialize(root);
    restoreStubs();
    assert.deepEqual(Object.keys(pieces), [path]);
    const uri = pieces[path]!;
    assert.match(uri, /^data:image\/svg\+xml;charset=utf-8,%3C/);
    assert.equal(html, `<img src="${uri}"><img src="/logo.svg">`);
  });
});

describe('piece artwork delivered with a snapshot', () => {
  const URI = 'data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E';

  function deliver(text: string) {
    const holder = add(document.body, 'script', { id: 'cv-piece-sources' });
    holder.textContent = text;
    inlineDocumentPieces();
    holder.remove();
  }

  test('accepts only piece paths with inline SVG artwork', () => {
    deliver(
      JSON.stringify({
        pieces: {
          '/piece/test/wK.svg': URI,
          '/fairypiece/test/nK.svg': URI,
          '/logo.svg': URI,
          '/piece/test/wQ.svg': 'https://evil.test/x.svg',
          '/piece/test/wR.svg': 7
        }
      })
    );
    const known = () =>
      [...inlinedPieceSources().keys()].filter((key) => key !== '');
    assert.deepEqual(known(), [
      '/piece/test/wK.svg',
      '/fairypiece/test/nK.svg'
    ]);
    for (const broken of ['{', '{"pieces":null}', '[]']) deliver(broken);
    inlineDocumentPieces();
    assert.equal(known().length, 2);
  });
});
