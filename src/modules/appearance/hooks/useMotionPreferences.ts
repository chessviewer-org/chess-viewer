import { useEffect, useLayoutEffect } from 'react';

import {
  DRAG_SENSITIVITY_CHANGE_EVENT,
  DRAG_SENSITIVITY_STORAGE_KEY,
  type DragSensitivity,
  readDragSensitivity
} from '@/lib/preferences/dragSensitivity';
import {
  applyReducedMotion,
  isReducedMotionPreference,
  readReducedMotionPreference,
  REDUCED_MOTION_CHANGE_EVENT,
  REDUCED_MOTION_STORAGE_KEY,
  type ReducedMotionPreference
} from '@/lib/preferences/reducedMotion';

import { syncFromCloud, usePreferenceSetting } from './usePreferenceSetting';

const OS_REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function useReducedMotionPreference(): void {
  useLayoutEffect(() => {
    const apply = () => applyReducedMotion(readReducedMotionPreference());
    apply();
    const onStorage = (e: StorageEvent) => {
      if (e.key === REDUCED_MOTION_STORAGE_KEY) apply();
    };
    const media = window.matchMedia(OS_REDUCED_MOTION);
    window.addEventListener(REDUCED_MOTION_CHANGE_EVENT, apply);
    window.addEventListener('storage', onStorage);
    media.addEventListener('change', apply);
    return () => {
      window.removeEventListener(REDUCED_MOTION_CHANGE_EVENT, apply);
      window.removeEventListener('storage', onStorage);
      media.removeEventListener('change', apply);
    };
  }, []);

  useEffect(
    () =>
      syncFromCloud(
        REDUCED_MOTION_STORAGE_KEY,
        REDUCED_MOTION_CHANGE_EVENT,
        isReducedMotionPreference
      ),
    []
  );
}

export function useReducedMotionSetting(): [
  ReducedMotionPreference,
  (next: ReducedMotionPreference) => void
] {
  return usePreferenceSetting(
    REDUCED_MOTION_STORAGE_KEY,
    REDUCED_MOTION_CHANGE_EVENT,
    readReducedMotionPreference
  );
}

export function useDragSensitivitySetting(): [
  DragSensitivity,
  (next: DragSensitivity) => void
] {
  return usePreferenceSetting(
    DRAG_SENSITIVITY_STORAGE_KEY,
    DRAG_SENSITIVITY_CHANGE_EVENT,
    readDragSensitivity
  );
}
