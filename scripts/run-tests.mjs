import { existsSync, globSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';
import { inspect, parseArgs } from 'node:util';
import { transformSync } from 'esbuild';

import { longestFirst, readDurations, writeDurations } from './test-order.ts';
import { renderReport } from './test-report.ts';

const COVERAGE_THRESHOLDS = { line: 97, branch: 93, function: 93 };
const MIN_FILE_LINE_COVERAGE = 75;
const MAX_UNTESTED_MODULES = 1;
const TEST_FILE = /^tests\/[a-z][A-Za-z0-9]*\/[a-z][A-Za-z0-9]*\.test\.ts$/;
const SOURCE_MODULES = 'src/**/*.{ts,tsx}';
const ASSERTION_PREFIX = 'assertions:';
const NATIVE_TOTAL =
  /^(tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) \d/;
const SLOWEST_SHOWN = 5;
const CONCURRENCY = availableParallelism();
const DURATIONS_FILE = 'node_modules/.cache/test-durations.json';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { coverage: { type: 'boolean', default: false } }
});

const violations = [];
const files = [
  ...new Set(
    positionals.length > 0 ? positionals : globSync('tests/*/*.test.ts')
  )
].sort();

for (const file of files)
  if (!TEST_FILE.test(file) || !existsSync(file))
    violations.push(
      `"${file}" is not an existing tests/<area>/<name>.test.ts file`
    );
if (files.length === 0) violations.push('no test files matched');

const durations = readDurations(DURATIONS_FILE);
const controller = new AbortController();
const reporter = new spec();
reporter.pipe(process.stdout);

let tests = 0;
let firstFailure = null;
let coverage = null;
let lastTest = null;
const completedFiles = new Set();
const suites = new Map();
const timings = [];
const gates = [];

const stream =
  violations.length === 0
    ? run({
        files: longestFirst(files, durations),
        concurrency: CONCURRENCY,
        signal: controller.signal,
        timeout: 60_000,
        env: {
          ...process.env,
          TZ: 'UTC',
          LANG: 'en_US.UTF-8',
          LC_ALL: 'en_US.UTF-8'
        },
        execArgv: [
          '--no-webstorage',
          '--enable-source-maps',
          '--import',
          new URL('./test-setup.mjs', import.meta.url).href
        ],
        ...(values.coverage && {
          coverage: true,
          coverageIncludeGlobs: [SOURCE_MODULES],
          coverageExcludeGlobs: ['**/*.d.ts']
        })
      })
    : [];

for await (const event of stream) {
  const { type, data } = event;
  if (type === 'test:coverage') coverage = data.summary;
  if (type === 'test:diagnostic' && data.message.startsWith(ASSERTION_PREFIX)) {
    if (
      lastTest &&
      lastTest.entryFile === data.entryFile &&
      lastTest.file === data.file &&
      lastTest.line === data.line &&
      lastTest.column === data.column
    ) {
      suiteOf(data.entryFile).assertions += Number(
        data.message.slice(ASSERTION_PREFIX.length)
      );
      lastTest = null;
      if (firstFailure) controller.abort();
    }
    continue;
  }
  if (firstFailure) {
    if (type !== 'test:diagnostic') controller.abort();
    continue;
  }

  // Node reports a synthetic file test when the child reports no results.
  // Its native totals would count that wrapper and any tests cancelled by us.
  if (
    type === 'test:diagnostic' &&
    !data.file &&
    NATIVE_TOTAL.test(data.message)
  )
    continue;
  if (type === 'test:summary' && data.entryFile) {
    completedFiles.add(data.entryFile);
    if (data.counts.tests === 0)
      stop(
        path.relative(process.cwd(), data.entryFile),
        'no tests ran in this file'
      );
  }

  const result = type === 'test:pass' || type === 'test:fail';
  const fileWrapper = !data.entryFile && (result || type === 'test:start');
  if (!fileWrapper) reporter.write(event);
  if (!result) continue;

  lastTest = null;
  const file = data.entryFile ?? data.file;
  const relativeFile = file
    ? path.relative(process.cwd(), file)
    : 'unknown file';
  if (fileWrapper) {
    if (type === 'test:fail') {
      const error = data.details?.error;
      const exit = error?.signal
        ? `signal ${error.signal}`
        : `exit code ${error?.exitCode ?? 'unknown'}`;
      stop(relativeFile, `test process failed (${exit}): ${errorText(error)}`);
    }
    continue;
  }

  const where = `${path.relative(process.cwd(), data.file ?? file)}:${data.line ?? '?'} › ${data.name}`;
  const directive =
    data.skip !== undefined
      ? 'skipped'
      : data.todo !== undefined
        ? 'todo'
        : null;
  if (data.details?.type !== 'suite') {
    const suite = suiteOf(file);
    tests++;
    suite.tests++;
    if (directive) {
      suite[directive]++;
    } else {
      lastTest = data;
      const ms = data.details?.duration_ms ?? 0;
      suite.ms += ms;
      if (type === 'test:fail') suite.failed++;
      timings.push({ name: data.name, ms });
    }
  }
  if (directive) {
    stop(where, `${directive} tests are prohibited`);
  } else if (type === 'test:fail') {
    const error = data.details?.error;
    const cause = error?.cause ?? error;
    stop(where, errorText(cause), lastTest !== null);
  }
}
reporter.end();

if (firstFailure)
  violations.push(
    `stopped at the first failure:\n    ${firstFailure.where}\n    ${firstFailure.message.split('\n').join('\n    ')}`
  );
else if (violations.length === 0) {
  for (const file of files)
    if (!completedFiles.has(path.resolve(file)))
      violations.push(`${file}: test process did not report a complete result`);
  if (tests === 0) violations.push('no tests ran');
  if (violations.length === 0 && values.coverage) checkCoverage();
}

finish();

function errorText(error) {
  return typeof error?.message === 'string' ? error.message : inspect(error);
}

function stop(where, message, waitForAssertionCount = false) {
  firstFailure = { where, message };
  // The child's assertion diagnostic follows its result event.
  if (!waitForAssertionCount) controller.abort();
}

function suiteOf(file) {
  const name = file ? path.relative(process.cwd(), file) : 'unknown file';
  let suite = suites.get(name);
  if (!suite) {
    suite = {
      name,
      tests: 0,
      failed: 0,
      skipped: 0,
      todo: 0,
      assertions: 0,
      ms: 0
    };
    suites.set(name, suite);
  }
  return suite;
}

function coverageAreas() {
  const areas = new Map();
  for (const file of coverage.files) {
    const name = path
      .relative(process.cwd(), file.path)
      .split(path.sep)
      .slice(0, 2)
      .join('/');
    const area = areas.get(name) ?? {
      name,
      files: 0,
      lines: [0, 0],
      branches: [0, 0],
      functions: [0, 0]
    };
    area.files++;
    area.lines[0] += file.coveredLineCount;
    area.lines[1] += file.totalLineCount;
    area.branches[0] += file.coveredBranchCount;
    area.branches[1] += file.totalBranchCount;
    area.functions[0] += file.coveredFunctionCount;
    area.functions[1] += file.totalFunctionCount;
    areas.set(name, area);
  }
  const ratio = ([covered, total]) =>
    total === 0 ? 100 : (covered / total) * 100;
  return [...areas.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((area) => ({
      name: area.name,
      files: area.files,
      line: ratio(area.lines),
      branch: ratio(area.branches),
      fn: ratio(area.functions)
    }));
}

function checkCoverage() {
  if (!coverage) {
    violations.push('coverage was requested but no report was produced');
    return;
  }
  for (const [kind, minimum] of Object.entries(COVERAGE_THRESHOLDS)) {
    const key = `covered${kind[0].toUpperCase()}${kind.slice(1)}Percent`;
    const actual = coverage.totals[key];
    gates.push({
      name: `${kind} coverage`,
      actual: `${actual.toFixed(2)}%`,
      required: `>= ${minimum}%`,
      passed: actual >= minimum
    });
    if (actual < minimum)
      violations.push(
        `${kind} coverage ${actual.toFixed(2)}% is below the required ${minimum}%`
      );
  }
  const weakest = coverage.files
    .filter(
      (file) =>
        file.coveredLinePercent < MIN_FILE_LINE_COVERAGE &&
        hasRuntimeCode(file.path)
    )
    .map(
      (file) =>
        `${path.relative(process.cwd(), file.path)} (${file.coveredLinePercent.toFixed(1)}%)`
    );
  gates.push({
    name: `files below ${MIN_FILE_LINE_COVERAGE}% line coverage`,
    actual: String(weakest.length),
    required: '0',
    passed: weakest.length === 0
  });
  if (weakest.length > 0)
    violations.push(
      `every file needs ${MIN_FILE_LINE_COVERAGE}% line coverage:\n    ${weakest.join('\n    ')}`
    );
  const loaded = new Set(coverage.files.map((file) => file.path));
  const untested = globSync(SOURCE_MODULES, { exclude: ['**/*.d.ts'] })
    .map((file) => path.resolve(file))
    .filter((file) => !loaded.has(file) && hasRuntimeCode(file));
  gates.push({
    name: 'modules never loaded by a test',
    actual: String(untested.length),
    required: `<= ${MAX_UNTESTED_MODULES}`,
    passed: untested.length <= MAX_UNTESTED_MODULES
  });
  if (untested.length > MAX_UNTESTED_MODULES)
    violations.push(
      `${untested.length} modules are never loaded by a test, above the limit of ${MAX_UNTESTED_MODULES}; test new modules:\n    ${untested.map((file) => path.relative(process.cwd(), file)).join('\n    ')}`
    );
}

function hasRuntimeCode(file) {
  const { code } = transformSync(readFileSync(file, 'utf8'), {
    loader: file.endsWith('.tsx') ? 'tsx' : 'ts',
    format: 'esm'
  });
  return code.replaceAll(/export\s*\{\s*\};?/g, '').trim() !== '';
}

function writeReport() {
  if (suites.size === 0) return;
  const report = renderReport({
    suites: [...suites.values()].sort((a, b) => a.name.localeCompare(b.name)),
    areas: coverage ? coverageAreas() : [],
    gates,
    slowest: timings.sort((a, b) => b.ms - a.ms).slice(0, SLOWEST_SHOWN),
    stoppedEarly: firstFailure !== null || completedFiles.size !== files.length
  });
  process.stderr.write(`\n${report}\n`);
}

function finish() {
  writeReport();
  writeDurations(
    DURATIONS_FILE,
    durations,
    [...suites.values()].filter(({ name }) =>
      completedFiles.has(path.resolve(name))
    )
  );
  if (violations.length === 0 && process.exitCode !== 1) {
    process.stderr.write(
      `\nStrict test policy: ${tests} tests passed in ${files.length} files\n`
    );
    return;
  }
  process.stderr.write(
    `\nStrict test policy violated:\n${violations.map((v) => `  ✖ ${v}`).join('\n')}\n`
  );
  process.exitCode = 1;
}
