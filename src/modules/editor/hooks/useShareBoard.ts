import { useCallback, useEffect, useMemo, useState } from 'react';

import { t } from '@/lib/language/translate';

interface SharePayload {
  fen: string;
  positionUrl: string;
}

function buildPositionUrl(fen: string): string {
  const url = new URL(window.location.origin + window.location.pathname);
  url.hash = new URLSearchParams({ position: fen }).toString();
  return url.toString();
}

type ShareNotify = (message: string, type: 'error' | 'info') => void;

interface UseShareBoardArgs {
  fen: string;
  onNotify?: ShareNotify;
}

const COPIED_FEEDBACK_MS = 2000;

export function useShareBoard({ fen, onNotify }: UseShareBoardArgs) {
  const [copied, setCopied] = useState(false);
  const payload = useMemo<SharePayload>(() => {
    const positionUrl = buildPositionUrl(fen);
    return { fen, positionUrl };
  }, [fen]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(payload.positionUrl);
      setCopied(true);
    } catch {
      onNotify?.(t('Could not copy link'), 'error');
    }
  }, [payload, onNotify]);

  return { payload, copied, copyLink };
}
