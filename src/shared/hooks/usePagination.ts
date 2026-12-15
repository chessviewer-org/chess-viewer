import { useCallback, useRef, useState } from 'react';

import { useValueChange } from '@/shared/hooks/useValueChange';
import { pageSwipe } from '@/shared/utils/pageSwipe';

export interface PaginationState {
  page: number;
  pageCount: number;
  goTo: (page: number) => void;
  next: () => void;
  prev: () => void;
  swipeHandlers: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchMove: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
    onTouchCancel: () => void;
  };
}

export function usePagination(
  itemCount: number,
  perPage: number
): PaginationState {
  const pageCount = Math.max(1, Math.ceil(itemCount / Math.max(1, perPage)));
  const [page, setPage] = useState(0);

  useValueChange(pageCount, () => setPage((p) => Math.min(p, pageCount - 1)));

  const goTo = useCallback(
    (next: number) => {
      setPage(Math.min(Math.max(0, next), pageCount - 1));
    },
    [pageCount]
  );

  const next = useCallback(() => {
    setPage((p) => (p + 1) % pageCount);
  }, [pageCount]);

  const prev = useCallback(() => {
    setPage((p) => (p - 1 + pageCount) % pageCount);
  }, [pageCount]);

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches.length === 1 ? e.touches[0] : null;
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.defaultPrevented || e.touches.length !== 1) touchStart.current = null;
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = touchStart.current;
      touchStart.current = null;
      const touch = e.changedTouches[0];
      if (!start || !touch || e.defaultPrevented) return;
      const direction = pageSwipe(start, {
        x: touch.clientX,
        y: touch.clientY
      });
      if (direction === 1) next();
      else if (direction === -1) prev();
    },
    [next, prev]
  );

  const onTouchCancel = useCallback(() => {
    touchStart.current = null;
  }, []);

  return {
    page,
    pageCount,
    goTo,
    next,
    prev,
    swipeHandlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel }
  };
}
