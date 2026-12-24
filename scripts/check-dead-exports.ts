import path from 'node:path';
import ts from 'typescript';

import { findDeadExports } from './dead-exports.ts';

const root = process.cwd();
const { config } = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
const { fileNames, options } = ts.parseJsonConfigFileContent(
  config,
  ts.sys,
  root
);
const program = ts.createProgram(fileNames, options);
const dead = findDeadExports(program, (file) =>
  file.startsWith(path.join(root, 'src/'))
);

for (const { path: file, line, name, reason } of dead)
  process.stderr.write(`${file}:${line}: ${name} ${reason}\n`);

if (dead.length > 0) {
  process.stderr.write(`\n${dead.length} dead exports\n`);
  process.exit(1);
}
process.stdout.write(
  `Dead export check: ${fileNames.length} files, nothing unused\n`
);
