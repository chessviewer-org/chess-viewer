import { globSync, readFileSync } from 'node:fs';

import { findStructureViolations } from './structure-rules.ts';

const PATTERNS = ['src/**/*.{ts,tsx,scss}', 'tests/**/*.{ts,mjs}'];

const files = globSync(PATTERNS).map((path) => ({
  path,
  source: readFileSync(path, 'utf8')
}));
const violations = findStructureViolations(files);

for (const { path, rule, message } of violations)
  process.stderr.write(`${path}: ${rule}: ${message}\n`);

if (violations.length > 0) {
  process.stderr.write(`\n${violations.length} structure violations\n`);
  process.exit(1);
}
process.stdout.write(
  `Structure check: ${files.length} files follow the rules\n`
);
