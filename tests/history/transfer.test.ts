import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { useHistoryTransfer } from '@/views/history/hooks/useHistoryTransfer';

import {
  card,
  downloads,
  FEN_A,
  FEN_B,
  FEN_C
} from '@tests/support/appDataFixtures';
import { actAsync, actSync, renderHook } from '@tests/support/dom';

describe('history transfer', () => {
  const entries = [card(1), card(2, { fen: FEN_B }), card(3, { fen: FEN_C })];

  function setup(selected: number[] = []) {
    const imported: ActiveHistoryEntry[][] = [];
    const h = renderHook(() =>
      useHistoryTransfer({
        entries,
        selectedIds: new Set(selected),
        onImport: (list) => imported.push(list)
      })
    );
    return { h, imported };
  }

  const fileOf = (content: string) =>
    new File([content], 'history.json', { type: 'application/json' });

  test('a bare array is imported like the envelope', async () => {
    const { h, imported } = setup();
    await actAsync(() =>
      h.current.importHistoryFile(
        fileOf(JSON.stringify([{ id: 5, fen: FEN_A }]))
      )
    );
    assert.equal(h.current.statusMessage, 'Imported: 1 position.');
    assert.deepStrictEqual(
      imported.map((list) => list.map(({ id, fen }) => ({ id, fen }))),
      [[{ id: 5, fen: FEN_A }]]
    );
    h.unmount();
  });

  test('exporting without a selection writes every entry in the versioned envelope', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved, revoked } = downloads();
    const { h } = setup();
    actSync(() => h.current.exportHistory());
    assert.equal(saved.length, 1);
    assert.equal(saved[0]?.name, 'chessviewer-history.json');
    assert.equal(saved[0]?.blob.type, 'application/json');
    assert.deepEqual(JSON.parse((await saved[0]?.blob.text()) ?? ''), {
      app: 'chessviewer-history',
      version: 1,
      entries: JSON.parse(JSON.stringify(entries))
    });
    assert.equal(h.current.statusMessage, 'Exported: 3 positions.');
    assert.deepEqual(revoked, []);
    t.mock.timers.tick(100);
    assert.deepEqual(revoked, ['blob:1']);
    h.unmount();
  });

  test('exporting with a selection writes only the selected entries', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const { h } = setup([3, 1, 99]);
    actSync(() => h.current.exportHistory());
    const payload = JSON.parse((await saved[0]?.blob.text()) ?? '') as {
      entries: { id: number }[];
    };
    assert.deepEqual(
      payload.entries.map(({ id }) => id),
      [1, 3]
    );
    assert.equal(h.current.statusMessage, 'Exported: 2 positions.');
    h.unmount();
  });

  test('a single selected entry is exported on its own', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const { h } = setup([2]);
    actSync(() => h.current.exportHistory());
    const payload = JSON.parse((await saved[0]?.blob.text()) ?? '') as {
      entries: { id: number }[];
    };
    assert.deepEqual(
      payload.entries.map(({ id }) => id),
      [2]
    );
    assert.equal(h.current.statusMessage, 'Exported: 1 position.');
    h.unmount();
  });

  test('an export file imports back through the sanitizer unchanged', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const exporter = setup();
    actSync(() => exporter.h.current.exportHistory());
    const text = (await saved[0]?.blob.text()) ?? '';
    const importer = setup();
    await actAsync(() => importer.h.current.importHistoryFile(fileOf(text)));
    assert.equal(importer.h.current.statusMessage, 'Imported: 3 positions.');
    assert.deepEqual(
      importer.imported[0]?.map(({ id, fen, isFavorite }) => [
        id,
        fen,
        isFavorite
      ]),
      [
        [1, FEN_A, false],
        [2, FEN_B, false],
        [3, FEN_C, false]
      ]
    );
    exporter.h.unmount();
    importer.h.unmount();
  });

  test('hostile JSON never reaches onImport and reports a precise message', async () => {
    const invalid = 'That file is not a valid history export.';
    const none = 'No valid positions were found in that file.';
    const cases: [string, string][] = [
      ['{not json', invalid],
      ['', invalid],
      ['null', none],
      ['42', none],
      ['"entries"', none],
      ['[]', none],
      ['{}', none],
      ['{"entries":"x"}', none],
      [
        '{"entries":{"0":{"id":1,"fen":"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"}}}',
        none
      ],
      [
        '[null,1,"x",[],{"id":"1","fen":"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"}]',
        none
      ],
      ['[{"id":1.5,"fen":"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"}]', none],
      ['[{"id":1,"fen":"<script>alert(1)</script>"}]', none],
      ['[{"id":1,"fen":"not a fen"}]', none],
      ['{"__proto__":{"entries":[]},"entries":[{"id":1}]}', none]
    ];
    for (const [content, message] of cases) {
      const { h, imported } = setup();
      await actAsync(() => h.current.importHistoryFile(fileOf(content)));
      assert.equal(h.current.statusMessage, message, content);
      assert.deepEqual(imported, [], content);
      h.unmount();
    }
  });

  test('invalid entries are dropped while valid ones in the same file are kept', async () => {
    const { h, imported } = setup();
    const content = JSON.stringify({
      entries: [
        { id: 1, fen: 'garbage' },
        { id: 2, fen: FEN_B, isFavorite: true, source: 'hacked' },
        { id: Number.MAX_SAFE_INTEGER + 2, fen: FEN_B }
      ]
    });
    await actAsync(() => h.current.importHistoryFile(fileOf(content)));
    assert.deepEqual(
      imported[0]?.map(({ id, isFavorite, source }) => [
        id,
        isFavorite,
        source
      ]),
      [[2, true, 'manual']]
    );
    assert.equal(h.current.statusMessage, 'Imported: 1 position.');
    h.unmount();
  });

  test('a file over 64 MB is rejected before it is read, exactly 64 MB is read', async () => {
    const sized = (size: number, content: string) =>
      Object.defineProperty(fileOf(content), 'size', { value: size });
    const limit = 64 * 1024 * 1024;
    const { h, imported } = setup();
    const read = mock.method(File.prototype, 'text');
    await actAsync(() => h.current.importHistoryFile(sized(limit + 1, '[]')));
    assert.equal(h.current.statusMessage, 'History files can be up to 64 MB.');
    assert.equal(read.mock.callCount(), 0);
    await actAsync(() => h.current.importHistoryFile(sized(limit, '[]')));
    assert.equal(read.mock.callCount(), 1);
    assert.equal(
      h.current.statusMessage,
      'No valid positions were found in that file.'
    );
    assert.deepEqual(imported, []);
    h.unmount();
  });

  test('a file that cannot be read reports the invalid-file message', async () => {
    const { h, imported } = setup();
    const unreadable = fileOf('[]');
    Object.defineProperty(unreadable, 'text', {
      value: () => Promise.reject(new Error('disk gone'))
    });
    await actAsync(() => h.current.importHistoryFile(unreadable));
    assert.equal(
      h.current.statusMessage,
      'That file is not a valid history export.'
    );
    assert.deepEqual(imported, []);
    h.unmount();
  });
});
