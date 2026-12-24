import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync
} from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import ts from 'typescript';

import {
  applyMutant,
  findMutants,
  type Mutant,
  rankSuites,
  unreachedLines
} from './mutations.ts';
import { resolveModule } from './test-alias-loader.mjs';

const USAGE =
  'Usage: pnpm mutate <src/file.ts …> [--suites 8] [--jobs 4] [--max 60]';
const SUITE_TIMEOUT_MS = 60_000;
const MIN_MUTANT_TIMEOUT_MS = 5_000;
const MUTANT_SLOWDOWN = 5;
const COVERAGE_FLAGS = [
  '--experimental-test-coverage',
  '--test-coverage-include=src/**',
  '--test-reporter=lcov'
];
const MEMORY_LIMIT_KB = 8_000_000;
const CACHE_DIR = 'node_modules/.cache/mutate';
const root = process.cwd();

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    suites: { type: 'string', default: '8' },
    jobs: { type: 'string', default: '4' },
    max: { type: 'string', default: '60' }
  }
});
const [suiteLimit, jobs, maxMutants] = [
  values.suites,
  values.jobs,
  values.max
].map(Number) as [number, number, number];

if (
  positionals.length === 0 ||
  ![suiteLimit, jobs, maxMutants].every((n) => Number.isInteger(n) && n > 0) ||
  !positionals.every((file) => /^src\/.+\.tsx?$/.test(file) && existsSync(file))
) {
  process.stderr.write(`${USAGE}\n`);
  process.exit(2);
}

const importCache = new Map<string, readonly string[]>();

function importsOf(file: string): readonly string[] {
  const cached = importCache.get(file);
  if (cached) return cached;
  const imports = ts
    .preProcessFile(readFileSync(file, 'utf8'), true, true)
    .importedFiles.map(({ fileName }) =>
      resolveModule(fileName, path.resolve(file))
    )
    .filter((found) => found !== null)
    .map((found) => path.relative(root, found))
    .filter((found) => /^(src|tests|scripts)\/.*\.tsx?$/.test(found));
  importCache.set(file, imports);
  return imports;
}

interface SuiteRun {
  passed: boolean;
  output: string;
}

function runSuite(
  suite: string,
  {
    timeout = SUITE_TIMEOUT_MS,
    mutation,
    coverage = false
  }: { timeout?: number; mutation?: string; coverage?: boolean } = {}
): Promise<SuiteRun> {
  return new Promise((resolve) => {
    const child = spawn(
      'sh',
      [
        '-c',
        `ulimit -v ${MEMORY_LIMIT_KB} 2>/dev/null; exec "$@"`,
        'sh',
        process.execPath,
        '--max-old-space-size=1024',
        '--no-webstorage',
        '--enable-source-maps',
        ...(coverage ? COVERAGE_FLAGS : []),
        '--import',
        './scripts/test-setup.mjs',
        suite
      ],
      {
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout,
        killSignal: 'SIGKILL',
        env: {
          ...process.env,
          TZ: 'UTC',
          LANG: 'en_US.UTF-8',
          LC_ALL: 'en_US.UTF-8',
          ...(mutation && { CV_MUTATION: mutation })
        }
      }
    );
    const chunks: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => {
      if (coverage) chunks.push(chunk);
    });
    child.on('close', (code) =>
      resolve({
        passed: code === 0,
        output: Buffer.concat(chunks).toString('utf8')
      })
    );
  });
}

async function inParallel<T>(
  items: readonly T[],
  work: (item: T) => Promise<void>
) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: jobs }, async () => {
      for (let item = queue.shift(); item; item = queue.shift())
        await work(item);
    })
  );
}

function sample(mutants: readonly Mutant[]): Mutant[] {
  const step = Math.max(1, mutants.length / maxMutants);
  return Array.from(
    { length: Math.min(maxMutants, mutants.length) },
    (_, index) => mutants[Math.floor(index * step)]!
  );
}

const allSuites = globSync('tests/*/*.test.ts').sort();
const ranked = new Map(
  positionals.map((file) => [file, rankSuites(file, allSuites, importsOf)])
);
const unreached = new Map<string, Map<string, Set<number>>>();
const duration = new Map<string, number>();
const broken: string[] = [];

interface Measured {
  milliseconds: number;
  output: string;
}

const digest = (parts: readonly string[]) =>
  createHash('sha256').update(parts.join('\0')).digest('hex');

const surroundings = digest([
  process.version,
  readFileSync('pnpm-lock.yaml', 'utf8'),
  ...globSync('{src,tests,public,scripts}/**/*.*', { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter(
      (file) =>
        file.includes(`${path.sep}scripts${path.sep}`) || !/\.tsx?$/.test(file)
    )
    .map((file) => {
      const { size, mtimeMs } = statSync(file);
      return `${path.relative(root, path.resolve(file))} ${size} ${Math.floor(mtimeMs)}`;
    })
    .sort()
]);

function measurementFile(suite: string): string {
  const files = new Set([suite]);
  for (const file of files)
    for (const imported of importsOf(file)) files.add(imported);
  const contents = [...files]
    .sort()
    .map((file) => `${file}\0${readFileSync(file, 'utf8')}`);
  return path.join(CACHE_DIR, `${digest([surroundings, ...contents])}.json`);
}

async function measure(suite: string): Promise<Measured | null> {
  const file = measurementFile(suite);
  if (existsSync(file))
    return JSON.parse(readFileSync(file, 'utf8')) as Measured;
  const start = performance.now();
  const { passed, output } = await runSuite(suite, { coverage: true });
  if (!passed) return null;
  const measured = { milliseconds: performance.now() - start, output };
  const unfinished = `${file}.${process.pid}`;
  writeFileSync(unfinished, JSON.stringify(measured));
  renameSync(unfinished, file);
  return measured;
}

mkdirSync(CACHE_DIR, { recursive: true });
await inParallel([...new Set([...ranked.values()].flat())], async (suite) => {
  const measured = await measure(suite);
  if (!measured) {
    broken.push(suite);
    return;
  }
  duration.set(suite, measured.milliseconds);
  unreached.set(suite, unreachedLines(measured.output));
});
if (broken.length > 0) {
  process.stderr.write(`Fails without a mutant: ${broken.join(', ')}\n`);
  process.exit(1);
}

async function survives(file: string, source: string, mutant: Mutant) {
  const mutation = JSON.stringify({
    file: path.resolve(file),
    source: applyMutant(source, mutant)
  });
  const suites = ranked
    .get(file)!
    .filter((suite) => {
      const skipped = unreached.get(suite)!.get(file);
      return (
        skipped !== undefined &&
        (mutant.runsOnLoad || !skipped.has(mutant.line))
      );
    })
    .slice(0, suiteLimit)
    .sort((a, b) => duration.get(a)! - duration.get(b)!);
  for (const suite of suites) {
    const timeout = Math.max(
      MIN_MUTANT_TIMEOUT_MS,
      Math.ceil(duration.get(suite)! * MUTANT_SLOWDOWN)
    );
    const { passed } = await runSuite(suite, { timeout, mutation });
    if (!passed) return null;
  }
  return suites.length === 0 ? 'not run ' : 'survived';
}

let survivors = 0;
for (const file of positionals) {
  const source = readFileSync(file, 'utf8');
  const mutants = findMutants(file, source);
  const chosen = sample(mutants);
  const alive: Array<{ mutant: Mutant; fate: string }> = [];
  await inParallel(chosen, async (mutant) => {
    const fate = await survives(file, source, mutant);
    if (fate) alive.push({ mutant, fate });
  });
  survivors += alive.length;
  process.stdout.write(
    `${file}: killed ${chosen.length - alive.length}/${chosen.length} (${mutants.length} possible)\n`
  );
  for (const { mutant, fate } of alive.sort(
    (a, b) => a.mutant.start - b.mutant.start
  ))
    process.stdout.write(
      `  ${fate} ${file}:${mutant.line}  ${mutant.original.replaceAll(/\s+/g, ' ').slice(0, 60)}  →  ${mutant.replacement.slice(0, 40)}\n`
    );
}
process.exitCode = survivors > 0 ? 1 : 0;
