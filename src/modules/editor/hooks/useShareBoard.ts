import { useMemo } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';

import { useCopyFeedback } from './useCopyFeedback';

function buildPositionUrl(fen: string): string {
  const url = new URL(window.location.origin + window.location.pathname);
  url.hash = new URLSearchParams({ position: fen }).toString();
  return url.toString();
}

interface UseShareBoardArgs {
  fen: string;
  onNotify?: Notify;
}

export function useShareBoard({ fen, onNotify }: UseShareBoardArgs) {
  const positionUrl = useMemo(() => buildPositionUrl(fen), [fen]);
  const { copied, copy } = useCopyFeedback(
    positionUrl,
    t('Could not copy link'),
    onNotify
  );

  return { positionUrl, copied, copyLink: copy };
}
