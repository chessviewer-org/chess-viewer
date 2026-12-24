import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { saveBlob } from '@/lib/platform/saveBlob';

import { restoreStubs, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

describe('saveBlob', () => {
  afterEach(restoreStubs);

  function capture() {
    const downloads: Array<Record<'download' | 'href' | 'rel', string>> = [];
    const connected: boolean[] = [];
    const revoked: string[] = [];
    stubProperty(URL, 'createObjectURL', () => 'blob:test-1');
    stubProperty(URL, 'revokeObjectURL', (url: string) => revoked.push(url));
    const click = HTMLElement.prototype.click;
    stubProperty(
      HTMLElement.prototype,
      'click',
      function (this: HTMLAnchorElement) {
        connected.push(this.isConnected);
        downloads.push({
          download: this.download,
          href: this.href,
          rel: this.rel
        });
        click.call(this);
      }
    );
    return { downloads, revoked, connected };
  }

  test('downloads under a safe name and extension, then cleans up', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { downloads, revoked, connected } = capture();
    saveBlob(new Blob(['x']), 'Mate in 2?', '.P/NG');
    assert.deepEqual(downloads, [
      { download: 'Mate_in_2-.png', href: 'blob:test-1', rel: 'noopener' }
    ]);
    assert.deepEqual(connected, [true]);
    assert.equal(document.body.querySelector('a'), null);
    t.mock.timers.tick(99);
    assert.deepEqual(revoked, []);
    t.mock.timers.tick(1);
    assert.deepEqual(revoked, ['blob:test-1']);
  });

  test('an extension without usable characters is dropped', () => {
    const { downloads } = capture();
    saveBlob(new Blob(['x']), 'notes', '.-');
    assert.equal(downloads[0]?.download, 'notes');
  });

  test('anything but a Blob is refused before a URL is made', () => {
    const { downloads } = capture();
    assert.throws(
      () => saveBlob('text' as unknown as Blob, 'x', 'txt'),
      new TypeError('saveBlob expects a Blob')
    );
    assert.deepEqual(downloads, []);
  });
});
