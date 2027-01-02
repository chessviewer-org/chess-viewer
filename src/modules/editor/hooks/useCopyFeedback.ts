import { useCallback, useEffect, useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';

const COPIED_FEEDBACK_MS = 2000;

export function useCopyFeedback(
  text: string,
  failure: string,
  onNotify: Notify | undefined
) {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    if (copiedText === null) return undefined;
    const timer = setTimeout(() => setCopiedText(null), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copiedText]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
    } catch {
      onNotify?.(failure, 'error');
    }
  }, [text, failure, onNotify]);

  return { copied: copiedText === text, copy };
}
