import type { PopeyeKeyword } from '@/shared/constants/popeyeLanguage';

export const needsParameters = (keyword: PopeyeKeyword | undefined) =>
  !!keyword?.syntax && !keyword.syntax.startsWith('Optional');

export function rankKeywords(
  sorted: readonly PopeyeKeyword[],
  term: string
): PopeyeKeyword[] {
  if (!term) return [...sorted];
  const starts = sorted.filter(({ name }) =>
    name.toLowerCase().startsWith(term)
  );
  const startSet = new Set(starts);
  const contains = sorted.filter(
    (keyword) =>
      !startSet.has(keyword) &&
      `${keyword.name} ${keyword.syntax ?? ''}`.toLowerCase().includes(term)
  );
  return [...starts, ...contains];
}

export function uniqueKeys(items: readonly { text: string }[]): string[] {
  const seen = new Map<string, number>();
  return items.map(({ text }) => {
    const count = (seen.get(text) ?? 0) + 1;
    seen.set(text, count);
    return `${text}#${count}`;
  });
}
