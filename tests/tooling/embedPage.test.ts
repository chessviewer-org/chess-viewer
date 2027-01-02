import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

test('the embedded page carries no account, history, settings or UI code', async () => {
  const { metafile } = await build({
    entryPoints: ['src/embed.ts'],
    bundle: true,
    metafile: true,
    write: false,
    logLevel: 'silent'
  });
  const files = Object.keys(metafile.inputs);
  assert.deepEqual(files.filter((file) => file.startsWith('src/')).sort(), [
    'src/embed.ts',
    'src/lib/chess/darkSquares.ts',
    'src/lib/pieces/pieceArtwork.ts',
    'src/lib/pieces/piecePath.ts',
    'src/lib/pieces/pieceSets.ts',
    'src/modules/embed/embedAddress.ts',
    'src/modules/embed/embedView.ts'
  ]);
  assert.deepEqual(
    files.filter(
      (file) => !file.startsWith('src/') && !file.includes('/problemist/')
    ),
    []
  );
});
