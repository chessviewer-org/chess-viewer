import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type Manifest, pageSizes } from '@scripts/bundle-budget';

test('a page weighs its entry and static imports, each file once', () => {
  const manifest: Manifest = {
    'index.html': {
      file: 'index.js',
      isEntry: true,
      imports: ['_shared.js'],
      css: ['index.css']
    },
    '_shared.js': { file: 'shared.js', imports: ['index.html'] },
    'src/views/a/APage.tsx': {
      file: 'a.js',
      isDynamicEntry: true,
      imports: ['_shared.js', '_board.js'],
      css: ['a.css']
    },
    'src/views/b/BPage.tsx': { file: 'b.js', isDynamicEntry: true },
    '_board.js': { file: 'board.js', css: ['board.css'] },
    'src/modules/heavy.ts': { file: 'heavy.js', isDynamicEntry: true }
  };
  const sizes: Record<string, number> = {
    'index.js': 1,
    'shared.js': 2,
    'a.js': 4,
    'board.js': 8,
    'b.js': 16,
    'heavy.js': 1000,
    'index.css': 1,
    'a.css': 2,
    'board.css': 4
  };
  assert.deepEqual(
    pageSizes(manifest, (file) => sizes[file]!),
    [
      { page: 'src/views/b/BPage.tsx', js: 19, css: 1 },
      { page: 'src/views/a/APage.tsx', js: 15, css: 7 }
    ]
  );
});
