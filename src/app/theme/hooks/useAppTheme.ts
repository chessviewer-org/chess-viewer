import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { canAnimateViewTransition } from '@/lib/platform/viewTransition';
import {
  isFollowingSystem,
  readThemeModePreference,
  resolveThemeMode,
  systemThemeMode,
  THEME_MODE_CHANGE_EVENT,
  type ThemeMode
} from '@/lib/preferences/themeMode';
import { useThemeModeSync } from '@/modules/appearance/hooks/useThemeMode';
declare global {
  interface Window {
    __INITIAL_THEME__?: string;
  }
}

function isTheme(value: string): value is ThemeMode {
  return value === 'light' || value === 'dark';
}

function getInitialTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    typeof window.__INITIAL_THEME__ === 'string' &&
    isTheme(window.__INITIAL_THEME__)
  ) {
    return window.__INITIAL_THEME__;
  }

  return resolveThemeMode(readThemeModePreference());
}

function primeThemeReveal(next: ThemeMode): void {
  const root = document.documentElement;
  const x = window.innerWidth;
  const y = 0;
  const radius = Math.hypot(window.innerWidth, window.innerHeight);
  root.style.setProperty('--theme-reveal-x', `${x}px`);
  root.style.setProperty('--theme-reveal-y', `${y}px`);
  root.style.setProperty('--theme-reveal-radius', `${radius}px`);
  root.setAttribute('data-theme-transition', `to-${next}`);
}

export function useAppTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const themeRef = useLatestRef(theme);

  useThemeModeSync();

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const applyTheme = useCallback(
    (next: ThemeMode) => {
      if (next === themeRef.current) return;
      if (!canAnimateViewTransition()) {
        setTheme(next);
        return;
      }
      primeThemeReveal(next);
      const transition = document.startViewTransition(() =>
        flushSync(() => setTheme(next))
      );
      const endReveal = () =>
        document.documentElement.removeAttribute('data-theme-transition');
      void transition.finished.then(endReveal, endReveal);
    },
    [themeRef]
  );

  useEffect(() => {
    const onChange = () =>
      applyTheme(resolveThemeMode(readThemeModePreference()));
    window.addEventListener(THEME_MODE_CHANGE_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(THEME_MODE_CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [applyTheme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    function handleMediaChange() {
      if (isFollowingSystem()) {
        applyTheme(systemThemeMode());
      }
    }

    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, [applyTheme]);
}
