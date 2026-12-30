import {
  type Dispatch,
  type SetStateAction,
  type TouchEvent,
  useCallback,
  useRef,
  useState
} from 'react';

import { useValueChange } from '@/lib/hooks/useValueChange';
import { pageIndex, useViewState } from '@/lib/hooks/useViewState';
import { pageSwipe } from '@/lib/platform/pageSwipe';

export interface PaginationState {
  page: number;
  pageCount: number;
  goTo: (page: number) => void;
  next: () => void;
  prev: () => void;
  swipeHandlers: {
    onTouchStart: (e: TouchEvent) => void;
    onTouchMove: (e: TouchEvent) => void;
    onTouchEnd: (e: TouchEvent) => void;
    onTouchCancel: () => void;
  };
}

export const usePagination = (itemCount: number, perPage: number) =>
  usePages(itemCount, perPage, useState(0));

export const useStoredPagination = (
  key: string,
  itemCount: number,
  perPage: number
) => usePages(itemCount, perPage, useViewState(key, 0, pageIndex));

function usePages(
  itemCount: number,
  perPage: number,
  [storedPage, setPage]: readonly [number, Dispatch<SetStateAction<number>>]
): PaginationState {
  const pageCount = Math.max(1, Math.ceil(itemCount / Math.max(1, perPage)));
  const lastPage = pageCount - 1;
  const page = Math.min(storedPage, lastPage);

  useValueChange(pageCount, () => setPage((p) => Math.min(p, lastPage)));

  const goTo = useCallback(
    (next: number) => {
      setPage(Math.min(Math.max(0, next), lastPage));
    },
    [lastPage, setPage]
  );

  const next = useCallback(() => {
    setPage((p) => (p >= lastPage ? 0 : p + 1));
  }, [lastPage, setPage]);

  const prev = useCallback(() => {
    setPage((p) => (p <= 0 ? lastPage : Math.min(p, lastPage) - 1));
  }, [lastPage, setPage]);

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = useCallback((e: TouchEvent) => {
    const touch = e.touches.length === 1 ? e.touches[0] : null;
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }, []);

  const onTouchMove = useCallback((e: TouchEvent) => {
    if (e.defaultPrevented || e.touches.length !== 1) touchStart.current = null;
  }, []);

  const onTouchEnd = useCallback(
    (e: TouchEvent) => {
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
