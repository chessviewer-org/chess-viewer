import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export type Durations = Record<string, number>;

export function readDurations(file: string): Durations {
  try {
    const stored: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof stored !== 'object' || stored === null) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(
        (entry): entry is [string, number] => typeof entry[1] === 'number'
      )
    );
  } catch {
    return {};
  }
}

export function longestFirst(
  files: readonly string[],
  durations: Durations
): string[] {
  const expected = (file: string) => durations[file] ?? Infinity;
  return [...files].sort((a, b) =>
    expected(a) === expected(b) ? 0 : expected(b) - expected(a)
  );
}

export function writeDurations(
  file: string,
  known: Durations,
  measured: Iterable<{ name: string; ms: number }>
): void {
  const next = { ...known };
  for (const { name, ms } of measured) next[name] = Math.round(ms);
  const unfinished = `${file}.${process.pid}`;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(unfinished, JSON.stringify(next));
  renameSync(unfinished, file);
}
