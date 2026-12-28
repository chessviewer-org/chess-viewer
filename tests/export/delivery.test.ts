import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { chooseFolderLocation, writeFolder } from '@/lib/platform/saveToFolder';
import { deliverExportFiles } from '@/modules/export/delivery/exportDelivery';

import {
  bytesOf,
  directoryHandle,
  downloads,
  exportFile
} from '@tests/support/appDataFixtures';
import { stubGlobal } from '@tests/support/globals';
import { readZip } from '@tests/support/readZip';

describe('saving to a folder', () => {
  test('there is no folder picker without browser support', async () => {
    stubGlobal('window', new EventTarget());
    assert.equal(await chooseFolderLocation(), undefined);
  });

  test('the picker is asked for a read-write export directory with a stable id', async () => {
    const requests: unknown[] = [];
    const handle = {};
    stubGlobal('window', {
      showDirectoryPicker: async (options: unknown) => {
        requests.push(options);
        return handle;
      }
    });
    assert.equal(await chooseFolderLocation(), handle);
    assert.deepEqual(requests, [
      { id: 'chessviewer-export', mode: 'readwrite' }
    ]);
  });

  test('dismissing the picker becomes a cancelled export that keeps the cause', async () => {
    const abort = new DOMException('dismissed', 'AbortError');
    stubGlobal('window', {
      showDirectoryPicker: async () => {
        throw abort;
      }
    });
    await assert.rejects(chooseFolderLocation(), (error: Error) => {
      assert.equal(error.message, 'Export cancelled');
      assert.equal(error.cause, abort);
      return true;
    });
  });

  test('other picker failures are rethrown unchanged', async () => {
    const denied = new DOMException('blocked', 'SecurityError');
    const plain = new Error('boom');
    for (const failure of [denied, plain]) {
      stubGlobal('window', {
        showDirectoryPicker: async () => {
          throw failure;
        }
      });
      await assert.rejects(
        chooseFolderLocation(),
        (error) => error === failure
      );
    }
  });

  test('files are written in order into a created sub folder and each is closed', async () => {
    const log: string[] = [];
    const { root, written } = directoryHandle(log);
    await writeFolder(root, 'set', [
      exportFile('a', 'png', 'AAA'),
      exportFile('b', 'svg', 'BBB')
    ]);
    assert.deepEqual(log, [
      'dir:set:{"create":true}',
      'file:a.png:{"create":true}',
      'close:a.png',
      'file:b.svg:{"create":true}',
      'close:b.svg'
    ]);
    assert.deepEqual(
      [...written],
      [
        ['a.png', 'AAA'],
        ['b.svg', 'BBB']
      ]
    );
  });

  test('a failing write stops the export before the next file', async () => {
    const log: string[] = [];
    const { root, written } = directoryHandle(log, 'b.svg');
    await assert.rejects(
      writeFolder(root, 'set', [
        exportFile('a', 'png', 'AAA'),
        exportFile('b', 'svg', 'BBB'),
        exportFile('c', 'png', 'CCC')
      ]),
      { message: 'disk full' }
    );
    assert.deepEqual([...written.keys()], ['a.png']);
    assert.deepEqual(log, [
      'dir:set:{"create":true}',
      'file:a.png:{"create":true}',
      'close:a.png',
      'file:b.svg:{"create":true}'
    ]);
  });
});

describe('export delivery', () => {
  const files = [
    exportFile('a', 'png', 'AAA', 'image/png'),
    exportFile('b', 'svg', '<svg/>', 'image/svg+xml')
  ];
  const names = (saved: { name: string }[]) => saved.map(({ name }) => name);

  test('nothing is delivered for an empty list', async () => {
    const { saved } = downloads();
    const log: string[] = [];
    const { root } = directoryHandle(log);
    await deliverExportFiles([], { zip: true }, 'set', root);
    assert.deepEqual(saved, []);
    assert.deepEqual(log, []);
  });

  test('plain delivery downloads each file under its own name', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: false }, undefined, undefined);
    assert.deepEqual(names(saved), ['a.png', 'b.svg']);
    assert.deepEqual(await Promise.all(saved.map(({ blob }) => blob.text())), [
      'AAA',
      '<svg/>'
    ]);
  });

  test('a chosen location with a folder name writes directly and downloads nothing', async () => {
    const { saved } = downloads();
    const { root, written } = directoryHandle([]);
    await deliverExportFiles(files, { zip: true }, 'set', root);
    assert.deepEqual(saved, []);
    assert.deepEqual(
      [...written],
      [
        ['a.png', 'AAA'],
        ['b.svg', '<svg/>']
      ]
    );
  });

  test('a location without a folder name falls back to the packaging choice', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const log: string[] = [];
    const { root } = directoryHandle(log);
    await deliverExportFiles(files, { zip: false }, undefined, root);
    assert.deepEqual(log, []);
    assert.deepEqual(names(saved), ['a.png', 'b.svg']);
  });

  test('zip packaging without a folder stores flat paths in the default archive', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: true }, undefined, undefined);
    assert.deepEqual(names(saved), ['chessboard-export.zip']);
    const entries = readZip(await bytesOf((saved[0] as { blob: Blob }).blob));
    assert.deepEqual(Object.keys(entries).sort(), ['a.png', 'b.svg']);
  });

  test('a folder name without a location zips the files inside that folder', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: false }, 'my-set', undefined);
    assert.deepEqual(names(saved), ['my-set.zip']);
    const entries = readZip(await bytesOf((saved[0] as { blob: Blob }).blob));
    assert.deepEqual(Object.keys(entries).sort(), [
      'my-set/a.png',
      'my-set/b.svg'
    ]);
    assert.equal(entries['my-set/a.png']?.content.toString(), 'AAA');
  });
});
