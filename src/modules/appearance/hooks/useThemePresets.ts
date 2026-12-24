import { useCallback, useEffect, useRef, useState } from 'react';

import { isHydrating } from '@/lib/platform/hydration';
import { logger } from '@/lib/platform/logger';
import { safeJSONParse } from '@/lib/utils/json';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

const CUSTOM_THEME_PRESETS_KEY = 'custom-theme-presets';

interface ThemePreset {
  id: number;
  name: string;
  light: string;
  dark: string;
  timestamp: number;
}

interface UseThemePresetsResult {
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

type Edit = (presets: ThemePreset[]) => ThemePreset[];

export function useThemePresets(): UseThemePresetsResult {
  const [customPresets, setCustomPresets] = useState<ThemePreset[]>(() =>
    isHydrating() ? [] : readLocalPresets()
  );
  const presetsRef = useRef(customPresets);
  const unsentRef = useRef<Edit[]>([]);
  const cloudRef = useRef<'unread' | 'reading' | 'read'>('unread');

  const show = useCallback((presets: ThemePreset[]) => {
    presetsRef.current = presets;
    setCustomPresets(presets);
  }, []);

  const store = useCallback(
    (presets: ThemePreset[]) => {
      show(presets);
      try {
        window.localStorage.setItem(
          CUSTOM_THEME_PRESETS_KEY,
          JSON.stringify(presets)
        );
      } catch (err) {
        logger.error('Failed to save theme presets:', err);
      }
    },
    [show]
  );

  const readCloud = useCallback(async () => {
    if (cloudRef.current !== 'unread') return;
    cloudRef.current = 'reading';
    try {
      const cloud = await syncStorage.read(CUSTOM_THEME_PRESETS_KEY);
      cloudRef.current = 'read';
      const saved = cloud
        ? safeJSONParse<ThemePreset[] | null>(cloud.value, null)
        : null;
      const edits = unsentRef.current.splice(0);
      if (Array.isArray(saved))
        store(edits.reduce((presets, edit) => edit(presets), saved));
      if (edits.length > 0)
        void syncStorage.set(
          CUSTOM_THEME_PRESETS_KEY,
          JSON.stringify(presetsRef.current)
        );
    } catch (err) {
      cloudRef.current = 'unread';
      logger.error('Failed to load theme presets:', err);
    }
  }, [store]);

  useEffect(() => {
    const load = async () => {
      show(readLocalPresets());
      await readCloud();
    };
    void load();
  }, [show, readCloud]);

  const persist = (edit: Edit) => {
    store(edit(presetsRef.current));
    if (cloudRef.current === 'read') {
      void syncStorage.set(
        CUSTOM_THEME_PRESETS_KEY,
        JSON.stringify(presetsRef.current)
      );
      return;
    }
    unsentRef.current.push(edit);
    void readCloud();
  };

  const savePreset = (name: string, light: string, dark: string) => {
    const now = Date.now();
    const preset = { id: now, name, light, dark, timestamp: now };
    persist((presets) => [...presets, preset]);
  };

  const updatePreset = (
    id: number,
    updates: Partial<Pick<ThemePreset, 'name' | 'light' | 'dark'>>
  ) => {
    persist((presets) =>
      presets.map((preset) =>
        preset.id === id ? { ...preset, ...updates } : preset
      )
    );
  };

  const deletePreset = (id: number) => {
    persist((presets) => presets.filter((preset) => preset.id !== id));
  };

  return { customPresets, savePreset, updatePreset, deletePreset };
}
