import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useElementWidth } from '@/lib/hooks/useElementWidth';
import { loadAnalyticsBeacon } from '@/lib/platform/analytics';
import { useResponsiveGrid } from '@/modules/appearance/ColorPicker/components/hooks/useResponsiveGrid';
import {
  BUILT_IN_TILES,
  customTile,
  findDuplicatePair,
  isSameColors,
  nextCustomName
} from '@/modules/appearance/ColorPicker/components/themeTiles';
import { sectionPanelId, sectionTabId } from '@/ui/SectionTabs/sectionIds';
import { docHref } from '@/views/docs/utils/docHref';

import { renderHook } from '@tests/support/dom';
import { stubProperty } from '@tests/support/globals';
import { fakeDocument, FakeElement, refTo } from '@tests/support/uiStateEnv';

import { FakeResizeObserver, onlyObserver, sizedElement } from './layoutSetup';

describe('link and id helpers', () => {
  test('the overview chapter is the docs root and every other chapter has its own page', () => {
    assert.equal(docHref('overview'), '/docs');
    assert.equal(docHref('latex'), '/docs/latex');
  });

  test('a section tab and its panel get distinct related ids', () => {
    assert.equal(sectionTabId('export', 'size'), 'export-size');
    assert.equal(sectionPanelId('export', 'size'), 'export-size-panel');
  });
});

describe('loadAnalyticsBeacon', () => {
  function stubHead() {
    const head = new FakeElement('head');
    stubProperty(head, 'appendChild', ((child: FakeElement) =>
      head.append(child)) as never);
    stubProperty(fakeDocument, 'head', head as never);
    stubProperty(
      fakeDocument,
      'createElement',
      ((tag: string) => new FakeElement(tag)) as never
    );
    stubProperty(
      fakeDocument,
      'getElementById',
      ((id: string) =>
        head.children.find((child) => Reflect.get(child, 'id') === id) ??
        null) as never
    );
    return head;
  }
  const env = Reflect.get(globalThis, '__VITE_TEST_ENV__') as object;

  test('nothing loads without a token', () => {
    const head = stubHead();
    loadAnalyticsBeacon();
    assert.equal(head.children.length, 0);
  });

  test('the beacon is added once with its token', () => {
    const head = stubHead();
    stubProperty(env, 'VITE_CF_BEACON_TOKEN', 'token-1');
    loadAnalyticsBeacon();
    loadAnalyticsBeacon();
    assert.equal(head.children.length, 1);
    const script = head.children[0] as FakeElement;
    assert.equal(script.tagName, 'SCRIPT');
    assert.equal(
      Reflect.get(script, 'src'),
      'https://static.cloudflareinsights.com/beacon.min.js'
    );
    assert.equal(Reflect.get(script, 'defer'), true);
    assert.equal(script.getAttribute('data-cf-beacon'), '{"token":"token-1"}');
  });
});

describe('useElementWidth', () => {
  test('follows the rounded width and ignores a collapsed element', () => {
    const element = sizedElement(320.6);
    const ref = refTo(element);
    const h = renderHook(() => useElementWidth(ref));
    assert.equal(h.current, 321);
    const observer = onlyObserver();
    assert.deepStrictEqual(observer.observed, [element]);
    observer.resize(400.2);
    assert.equal(h.current, 400);
    observer.resize(0);
    assert.equal(h.current, 400);
    h.unmount();
    assert.equal(observer.disconnected, true);
  });

  test('stays at zero without an element', () => {
    const ref = refTo(null);
    const h = renderHook(() => useElementWidth(ref));
    assert.equal(h.current, 0);
    assert.equal(FakeResizeObserver.instances.length, 0);
    h.unmount();
  });
});

describe('useResponsiveGrid', () => {
  test('fits columns between five and ten and drops a row when narrow', () => {
    stubProperty(fakeDocument, 'querySelector', (() => null) as never);
    const ref = refTo(sizedElement(480));
    const h = renderHook(() => useResponsiveGrid(ref, undefined));
    assert.deepStrictEqual(h.current, { cols: 7, rows: 4 });
    const observer = onlyObserver();
    observer.resize(479);
    assert.deepStrictEqual(h.current, { cols: 7, rows: 3 });
    observer.resize(100);
    assert.deepStrictEqual(h.current, { cols: 5, rows: 3 });
    observer.resize(2000);
    assert.deepStrictEqual(h.current, { cols: 10, rows: 4 });
    h.unmount();
    assert.equal(observer.disconnected, true);
  });

  test('starts from the open picker width and respects the row limit', () => {
    const selectors: string[] = [];
    stubProperty(fakeDocument, 'querySelector', ((selector: string) => {
      selectors.push(selector);
      return sizedElement(608);
    }) as never);
    const ref = refTo(null);
    const h = renderHook(() => useResponsiveGrid(ref, 2));
    assert.deepStrictEqual(h.current, { cols: 10, rows: 2 });
    assert.deepStrictEqual(selectors, ['.pickerContainer']);
    h.unmount();
  });
});

describe('theme tiles', () => {
  const custom = { id: 7, name: 'Mine', light: '#ABCDEF', dark: '#012345' };

  test('a saved preset keeps its id and cannot collide with a built-in key', () => {
    assert.deepStrictEqual(customTile(custom), {
      key: 'c-7',
      name: 'Mine',
      light: '#ABCDEF',
      dark: '#012345',
      custom: 7
    });
    assert.equal(
      BUILT_IN_TILES.every((tile) => tile.key.startsWith('b-')),
      true
    );
  });

  test('duplicates are found by both colours regardless of case', () => {
    const builtIn = BUILT_IN_TILES[0];
    assert.ok(builtIn);
    assert.equal(
      findDuplicatePair(
        builtIn.light.toUpperCase(),
        builtIn.dark.toUpperCase(),
        []
      ),
      builtIn
    );
    assert.equal(findDuplicatePair('#abcdef', '#012345', [custom]), custom);
    assert.equal(findDuplicatePair('#abcdef', '#012346', [custom]), undefined);
    assert.equal(isSameColors(custom, '#abcdef', '#012345'), true);
    assert.equal(isSameColors(custom, '#abcdee', '#012345'), false);
  });

  test('a new preset name skips the ones already used', () => {
    assert.equal(nextCustomName([]), 'Custom 1');
    assert.equal(
      nextCustomName([custom, { ...custom, name: 'CUSTOM 3' }]),
      'Custom 4'
    );
  });
});
