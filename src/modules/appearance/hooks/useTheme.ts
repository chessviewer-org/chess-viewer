import { sanitizeHexColor } from 'problemist';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { logger } from '@/lib/platform/logger';
import { safeJSONParse } from '@/lib/utils/json';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

interface UseThemeResult {
  lightSquare: string;
  darkSquare: string;
  setLightSquare: (color: string) => void;
  setDarkSquare: (color: string) => void;
}

export function useTheme({
  initialLight = '#f0d9b5',
  initialDark = '#b58863'
} = {}): UseThemeResult {
  const [lightSquare, setLightSquare] = useState(initialLight);
  const [darkSquare, setDarkSquare] = useState(initialDark);
  const [isHydrated, setIsHydrated] = useState(false);
  const syncedRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    type SavedTheme = { light: string; dark: string };
    let shown = { light: initialLight, dark: initialDark };
    const show = (saved: SavedTheme) => {
      shown = {
        light: sanitizeHexColor(saved.light, initialLight),
        dark: sanitizeHexColor(saved.dark, initialDark)
      };
      setLightSquare(shown.light);
      setDarkSquare(shown.dark);
    };

    try {
      const local = window.localStorage.getItem('chess-theme');
      const saved = local
        ? safeJSONParse<SavedTheme | null>(local, null)
        : null;
      if (saved) show(saved);
    } catch (err) {
      logger.error('Failed to load theme:', err);
    }

    const loadCloudTheme = async () => {
      try {
        const cloud = await syncStorage.read('chess-theme');
        const saved =
          cloud && typeof cloud.value === 'string'
            ? safeJSONParse<SavedTheme | null>(cloud.value, null)
            : null;
        if (saved) {
          show(saved);
          syncedRef.current = JSON.stringify(shown);
        }
      } catch (err) {
        syncedRef.current = JSON.stringify(shown);
        logger.error('Failed to load theme:', err);
      } finally {
        setIsHydrated(true);
      }
    };

    void loadCloudTheme();
  }, [initialLight, initialDark]);

  useEffect(() => {
    if (!isHydrated) return;

    const timer = setTimeout(() => {
      const data = JSON.stringify({ light: lightSquare, dark: darkSquare });
      try {
        window.localStorage.setItem('chess-theme', data);
        if (data === syncedRef.current) return;
        syncedRef.current = data;
        void syncStorage.set('chess-theme', data);
      } catch (err) {
        logger.error('Failed to save theme:', err);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [lightSquare, darkSquare, isHydrated]);

  return { lightSquare, darkSquare, setLightSquare, setDarkSquare };
}

export function useSyncedBoardColors(
  setLightSquare: (color: string) => void,
  setDarkSquare: (color: string) => void
): void {
  useLayoutEffect(() => {
    const readFromStorage = () => {
      const light = window.localStorage.getItem('chess-light-square');
      const dark = window.localStorage.getItem('chess-dark-square');
      if (light !== null) {
        setLightSquare(
          sanitizeHexColor(safeJSONParse(light, '#f0d9b5'), '#f0d9b5')
        );
      }
      if (dark !== null) {
        setDarkSquare(
          sanitizeHexColor(safeJSONParse(dark, '#b58863'), '#b58863')
        );
      }
    };

    readFromStorage();
    window.addEventListener('storage', readFromStorage);

    const onVisible = () => {
      if (document.visibilityState === 'visible') readFromStorage();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.removeEventListener('storage', readFromStorage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [setLightSquare, setDarkSquare]);
}

export { useThemeMode, useThemeModeSync } from './useThemeMode';
export * from './useThemePresets';
