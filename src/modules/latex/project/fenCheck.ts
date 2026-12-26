import {
  normalizePositionFEN as normalizeFEN,
  validateFENDetailed
} from 'problemist/fairy';

import { t } from '@/lib/language/translate';
import { memoizeString } from '@/lib/utils/memoize';

const checkedFen = memoizeString(
  (fen): { readonly fen: string; readonly problem: string | null } => {
    const trimmed = fen.trim();
    if (!trimmed) return { fen: '', problem: t('FEN is empty') };
    try {
      const normalized = normalizeFEN(trimmed);
      const { isValid, errorMessage } = validateFENDetailed(normalized);
      return {
        fen: normalized,
        problem: isValid ? null : (errorMessage ?? t('Invalid FEN'))
      };
    } catch (err: unknown) {
      return {
        fen: trimmed,
        problem: err instanceof Error ? err.message : t('Invalid FEN')
      };
    }
  }
);

export function usableFen(fen: string): string | null {
  const { fen: normalized, problem } = checkedFen(fen);
  return problem === null ? normalized : null;
}

export function fenProblem(fen: string): string | null {
  return checkedFen(fen).problem;
}
