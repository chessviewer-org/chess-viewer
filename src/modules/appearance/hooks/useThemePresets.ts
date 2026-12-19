import { safeJSONParse } from '@chessviewer-org/chess-viewer';
import { useEffect, useState } from 'react';

import { isHydrating } from '@/lib/platform/hydration';
import { logger } from '@/lib/platform/logger';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

const CUSTOM_THEME_PRESETS_KEY = 'custom-theme-presets';

export interface ThemePreset {
  id: number;
  name: string;
  light: string;
  dark: string;
  timestamp: number;
}

export interface UseThemePresetsResult {
  customPresets: ThemePreset[];
  savePreset: (name: string, light: string, dark: string) => void;
  deletePreset: (id: number) => void;
  updatePreset: (
    id: number,
    updates: Partial<Pick<ThemePreset, 'name' | 'light' | 'dark'>>
  ) => void;
}

function readLocalPresets(): ThemePreset[] {
  try {
    const local = window.localStorage.getItem(CUSTOM_THEME_PRESETS_KEY);
    const presets = local ? safeJSONParse<ThemePreset[]>(local, []) : [];
    return Array.isArray(presets) ? presets : [];
  } catch {
    return [];
  }
}

export function useThemePresets(): UseThemePresetsResult {
  const [customPresets, setCustomPresets] = useState<ThemePreset[]>(() =>
    isHydrating() ? [] : readLocalPresets()
  );

  useEffect(() => {
    const load = async () => {
      try {
        const localPresets = readLocalPresets();
        setCustomPresets((prev) => (prev.length > 0 ? prev : localPresets));

        const cloud = await syncStorage.get(CUSTOM_THEME_PRESETS_KEY);
        if (cloud && typeof cloud.value === 'string') {
          const cloudPresets = safeJSONParse<ThemePreset[] | null>(
            cloud.value,
            null
          );
          if (
            Array.isArray(cloudPresets) &&
            JSON.stringify(cloudPresets) !== JSON.stringify(localPresets)
          ) {
            setCustomPresets(cloudPresets);
            window.localStorage.setItem(
              CUSTOM_THEME_PRESETS_KEY,
              JSON.stringify(cloudPresets)
            );
          }
        }
      } catch (err) {
        logger.error('Failed to load theme presets:', err);
      }
    };

    void load();
  }, []);

  const persist = (presets: ThemePreset[]) => {
    setCustomPresets(presets);
    const data = JSON.stringify(presets);
    try {
      window.localStorage.setItem(CUSTOM_THEME_PRESETS_KEY, data);
      void syncStorage.set(CUSTOM_THEME_PRESETS_KEY, data);
    } catch (err) {
      logger.error('Failed to save theme presets:', err);
    }
  };

  const savePreset = (name: string, light: string, dark: string) => {
    persist([
      ...customPresets,
      { id: Date.now(), name, light, dark, timestamp: Date.now() }
    ]);
  };

  const updatePreset = (
    id: number,
    updates: Partial<Pick<ThemePreset, 'name' | 'light' | 'dark'>>
  ) => {
    persist(
      customPresets.map((preset) =>
        preset.id === id ? { ...preset, ...updates } : preset
      )
    );
  };

  const deletePreset = (id: number) => {
    persist(customPresets.filter((preset) => preset.id !== id));
  };

  return { customPresets, savePreset, updatePreset, deletePreset };
}
