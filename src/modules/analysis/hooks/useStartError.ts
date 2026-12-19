import { useMemo, useRef } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { useLatestRef } from '@/lib/hooks/useLatestRef';

export function useStartError(onNotify: Notify | undefined) {
  const notify = useLatestRef(onNotify);
  const last = useRef('');
  return useMemo(
    () => ({
      fail(error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : 'This position cannot be analyzed.';
        if (message !== last.current) notify.current?.(message, 'error');
        last.current = message;
        return message;
      },
      clear() {
        last.current = '';
      }
    }),
    [notify]
  );
}
