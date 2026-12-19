import type { BoardArrow } from '@/lib/engines/core/arrows';

export function readSnapshotArrows(
  variant: 'standard' | 'fairy',
  fen: string
): BoardArrow[] {
  const saved = document.querySelector<HTMLElement>(
    `#root [data-palette-mode="${variant}"][data-snapshot-arrows]`
  )?.dataset['snapshotArrows'];
  if (!saved) return [];
  try {
    const value = JSON.parse(saved);
    if (value?.fen !== fen || !Array.isArray(value.arrows)) return [];
    const square = (coords: unknown) =>
      Array.isArray(coords) &&
      coords.length === 2 &&
      coords.every((n) => Number.isInteger(n) && n >= 0 && n < 8);
    return value.arrows.filter(
      (arrow: BoardArrow) =>
        arrow &&
        square(arrow.from) &&
        square(arrow.to) &&
        Number.isInteger(arrow.rank) &&
        arrow.rank >= 0 &&
        (arrow.tone === 'hint' || arrow.tone === 'threat')
    );
  } catch {
    return [];
  }
}
