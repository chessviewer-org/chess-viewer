export interface SuiteRow {
  name: string;
  tests: number;
  failed: number;
  skipped: number;
  todo: number;
  assertions: number;
  ms: number;
}

export interface AreaRow {
  name: string;
  files: number;
  line: number;
  branch: number;
  fn: number;
}

export interface GateRow {
  name: string;
  actual: string;
  required: string;
  passed: boolean;
}

export interface SlowTest {
  name: string;
  ms: number;
}

export interface TestReport {
  suites: readonly SuiteRow[];
  areas: readonly AreaRow[];
  gates: readonly GateRow[];
  slowest: readonly SlowTest[];
  stoppedEarly: boolean;
}

const percent = (value: number) => `${value.toFixed(2)}%`;
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)}s`;
const count = (value: number) => value.toLocaleString('en-US');

export function renderTable(
  title: string,
  headers: readonly string[],
  rows: readonly (readonly string[])[],
  footer?: readonly string[]
): string {
  const all = footer ? [headers, ...rows, footer] : [headers, ...rows];
  const widths = headers.map((_, column) =>
    Math.max(...all.map((row) => (row[column] ?? '').length))
  );
  const line = (left: string, middle: string, right: string) =>
    `${left}${widths.map((width) => '─'.repeat(width + 2)).join(middle)}${right}`;
  const cells = (row: readonly string[]) =>
    `│ ${widths
      .map((width, column) => {
        const cell = row[column] ?? '';
        return column === 0 ? cell.padEnd(width) : cell.padStart(width);
      })
      .join(' │ ')} │`;
  return [
    title,
    line('┌', '┬', '┐'),
    cells(headers),
    line('├', '┼', '┤'),
    ...rows.map(cells),
    ...(footer ? [line('├', '┼', '┤'), cells(footer)] : []),
    line('└', '┴', '┘')
  ].join('\n');
}

function suitesTable(suites: readonly SuiteRow[]) {
  const sum = (pick: (row: SuiteRow) => number) =>
    suites.reduce((total, row) => total + pick(row), 0);
  const passed = (row: SuiteRow) =>
    row.tests - row.failed - row.skipped - row.todo;
  return renderTable(
    'Test suites',
    [
      'Suite',
      'Tests',
      'Passed',
      'Failed',
      'Skipped',
      'Todo',
      'Assertions',
      'Time'
    ],
    suites.map((row) => [
      row.name,
      count(row.tests),
      count(passed(row)),
      count(row.failed),
      count(row.skipped),
      count(row.todo),
      count(row.assertions),
      seconds(row.ms)
    ]),
    [
      `Total (${suites.length})`,
      count(sum((row) => row.tests)),
      count(sum(passed)),
      count(sum((row) => row.failed)),
      count(sum((row) => row.skipped)),
      count(sum((row) => row.todo)),
      count(sum((row) => row.assertions)),
      seconds(sum((row) => row.ms))
    ]
  );
}

export function renderReport(report: TestReport): string {
  const sections = [suitesTable(report.suites)];
  if (report.areas.length > 0)
    sections.push(
      renderTable(
        'Coverage by area',
        ['Area', 'Files', 'Lines', 'Branches', 'Functions'],
        report.areas.map((row) => [
          row.name,
          count(row.files),
          percent(row.line),
          percent(row.branch),
          percent(row.fn)
        ])
      )
    );
  if (report.gates.length > 0)
    sections.push(
      renderTable(
        'Quality gates',
        ['Gate', 'Actual', 'Required', 'Status'],
        report.gates.map((row) => [
          row.name,
          row.actual,
          row.required,
          row.passed ? 'PASS' : 'FAIL'
        ])
      )
    );
  if (report.slowest.length > 0)
    sections.push(
      renderTable(
        'Slowest tests',
        ['Test', 'Time'],
        report.slowest.map((row) => [row.name, seconds(row.ms)])
      )
    );
  if (report.stoppedEarly)
    sections.push(
      'Incomplete run. The tables include only the results received before it stopped.'
    );
  return sections.join('\n\n');
}
