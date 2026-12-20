import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { unzipSync } from 'fflate';

import { chooseFolderLocation, writeFolder } from '@/lib/platform/saveToFolder';
import { zipFiles } from '@/lib/platform/zipFiles';
import { deliverExportFiles } from '@/modules/export/delivery/exportDelivery';

import {
  bytesOf,
  directoryHandle,
  downloads,
  exportFile,
  textOf
} from '@tests/support/appDataFixtures';
import { stubGlobal } from '@tests/support/globals';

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

describe('zip archives', () => {
  test('entries round-trip with their paths and exact bytes', async () => {
    const archive = await zipFiles([
      { path: 'one/a.png', blob: new Blob(['hello'], { type: 'image/png' }) },
      { path: 'b.svg', blob: new Blob(['<svg/>'], { type: 'image/svg+xml' }) }
    ]);
    assert.equal(archive.type, 'application/zip');
    const entries = unzipSync(await bytesOf(archive));
    assert.deepEqual(Object.keys(entries).sort(), ['b.svg', 'one/a.png']);
    assert.equal(textOf(entries['one/a.png'] as Uint8Array), 'hello');
    assert.equal(textOf(entries['b.svg'] as Uint8Array), '<svg/>');
  });

  test('raster images are stored uncompressed while SVG text is deflated', async () => {
    const method = async (type: string) => {
      const archive = await zipFiles([
        { path: 'f', blob: new Blob(['a'.repeat(500)], { type }) }
      ]);
      const header = await bytesOf(archive);
      return (header[8] ?? 0) | ((header[9] ?? 0) << 8);
    };
    assert.deepEqual(
      [
        await method('image/png'),
        await method('image/jpeg'),
        await method(''),
        await method('image/svg+xml')
      ],
      [0, 0, 0, 8]
    );
  });

  test('an empty list produces a valid empty archive', async () => {
    const archive = await zipFiles([]);
    assert.deepEqual(Object.keys(unzipSync(await bytesOf(archive))), []);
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
    const entries = unzipSync(await bytesOf((saved[0] as { blob: Blob }).blob));
    assert.deepEqual(Object.keys(entries).sort(), ['a.png', 'b.svg']);
  });

  test('a folder name without a location zips the files inside that folder', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: false }, 'my-set', undefined);
    assert.deepEqual(names(saved), ['my-set.zip']);
    const entries = unzipSync(await bytesOf((saved[0] as { blob: Blob }).blob));
    assert.deepEqual(Object.keys(entries).sort(), [
      'my-set/a.png',
      'my-set/b.svg'
    ]);
    assert.equal(textOf(entries['my-set/a.png'] as Uint8Array), 'AAA');
  });
});
