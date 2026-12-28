import { useEffect, useLayoutEffect } from 'react';

import {
  applyColorVision,
  COLOR_VISION_CHANGE_EVENT,
  COLOR_VISION_STORAGE_KEY,
  type ColorVisionPreference,
  isColorVisionPreference,
  readColorVisionPreference
} from '@/lib/preferences/colorVision';
import {
  applyContrast,
  CONTRAST_CHANGE_EVENT,
  CONTRAST_STORAGE_KEY,
  type ContrastPreference,
  isContrastPreference,
  readContrastPreference
} from '@/lib/preferences/contrastPreference';

import { syncFromCloud, usePreferenceSetting } from './usePreferenceSetting';

export function useColorVision(): void {
  useLayoutEffect(() => {
    const apply = () => applyColorVision(readColorVisionPreference());
    apply();
    const onStorage = (e: StorageEvent) => {
      if (e.key === COLOR_VISION_STORAGE_KEY) apply();
    };
    window.addEventListener(COLOR_VISION_CHANGE_EVENT, apply);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(COLOR_VISION_CHANGE_EVENT, apply);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(
    () =>
      syncFromCloud(
        COLOR_VISION_STORAGE_KEY,
        COLOR_VISION_CHANGE_EVENT,
        isColorVisionPreference
      ),
    []
  );
}

export function useColorVisionSetting(): [
  ColorVisionPreference,
  (next: ColorVisionPreference) => void
] {
  return usePreferenceSetting(
    COLOR_VISION_STORAGE_KEY,
    COLOR_VISION_CHANGE_EVENT,
    readColorVisionPreference
  );
}

export function useContrast(): void {
  useLayoutEffect(() => {
    const apply = () => applyContrast(readContrastPreference());
    apply();
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONTRAST_STORAGE_KEY) apply();
    };
    window.addEventListener(CONTRAST_CHANGE_EVENT, apply);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CONTRAST_CHANGE_EVENT, apply);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(
    () =>
      syncFromCloud(
        CONTRAST_STORAGE_KEY,
        CONTRAST_CHANGE_EVENT,
        isContrastPreference
      ),
    []
  );
}

export function useContrastSetting(): [
  ContrastPreference,
  (next: ContrastPreference) => void
] {
  return usePreferenceSetting(
    CONTRAST_STORAGE_KEY,
    CONTRAST_CHANGE_EVENT,
    readContrastPreference
  );
}
