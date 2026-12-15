import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const { compilerOptions } = JSON.parse(
  readFileSync(new URL('tsconfig.json', root), 'utf8')
);

const stripWildcard = (value) => value.replace(/\/\*$/, '');

export const pathAliases = Object.fromEntries(
  Object.entries(compilerOptions.paths).map(([name, [target]]) => [
    stripWildcard(name),
    fileURLToPath(new URL(stripWildcard(target), root))
  ])
);
