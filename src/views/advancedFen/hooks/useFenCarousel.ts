import { useCallback, useEffect, useState } from 'react';

import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { pageIndex, useViewState } from '@/lib/hooks/useViewState';
import { isTextEntryTarget } from '@/lib/platform/pageScroll';

const { DEFAULT_INTERVAL } = ADVANCED_FEN_CONFIG;

export function useFenCarousel(count: number, onEscape: () => void) {
  const [currentIndex, setCurrentIndex] = useViewState(
    'cv_carousel_index',
    0,
    pageIndex
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [intervalTime, setIntervalTime] = useState(DEFAULT_INTERVAL);
  const [showIntervalMenu, setShowIntervalMenu] = useState(false);

  const step = useCallback(
    (delta: number) => {
      if (count) setCurrentIndex((p) => (p + delta + count) % count);
    },
    [count, setCurrentIndex]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isTextEntryTarget(e.target)) return;
      if (e.key === 'Escape') onEscape();
      else if (!count) return;
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
      else if (
        e.key === ' ' &&
        !(e.target instanceof Element && e.target.closest('button, a'))
      ) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, step, onEscape]);

  useEffect(() => {
    if (!isPlaying || !count) return;
    const timer = setInterval(() => step(1), intervalTime * 1000);
    return () => clearInterval(timer);
  }, [isPlaying, intervalTime, count, step]);

  return {
    currentIndex,
    setCurrentIndex,
    isPlaying,
    intervalTime,
    showIntervalMenu,
    previous: () => step(-1),
    next: () => step(1),
    togglePlay: () => setIsPlaying((p) => !p),
    toggleIntervalMenu: () => setShowIntervalMenu((p) => !p),
    selectInterval: (seconds: number) => {
      setIntervalTime(seconds);
      setShowIntervalMenu(false);
    }
  };
}
