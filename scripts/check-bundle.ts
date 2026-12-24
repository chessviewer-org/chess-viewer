import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

import { type Manifest, pageSizes } from './bundle-budget.ts';

const MAX_PAGE_JS_KB = 165;
const MAX_PAGE_CSS_KB = 31;

const outDir = process.argv[2] ?? 'dist';
const manifest = JSON.parse(
  readFileSync(path.join(outDir, '.vite/manifest.json'), 'utf8')
) as Manifest;
const sizes = pageSizes(
  manifest,
  (file) => gzipSync(readFileSync(path.join(outDir, file))).length / 1024
);

if (sizes.length === 0) {
  process.stderr.write(`Bundle check: no pages in ${outDir}\n`);
  process.exit(1);
}

let failed = false;
for (const { page, js, css } of sizes) {
  const over = js > MAX_PAGE_JS_KB || css > MAX_PAGE_CSS_KB;
  failed ||= over;
  process.stdout.write(
    `${over ? '✖' : '✔'} ${path.basename(page, '.tsx').padEnd(22)} ${js.toFixed(1).padStart(6)} KB js ${css.toFixed(1).padStart(6)} KB css (gzip)\n`
  );
}
if (failed) {
  process.stderr.write(
    `Bundle check: a page may load at most ${MAX_PAGE_JS_KB} KB of JavaScript and ${MAX_PAGE_CSS_KB} KB of CSS; load the new code on demand\n`
  );
  process.exitCode = 1;
}
