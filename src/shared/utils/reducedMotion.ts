import { readPreference } from './preferenceStorage';

export type ReducedMotionPreference = 'system' | 'reduce' | 'full';

const DEFAULT_REDUCED_MOTION: ReducedMotionPreference = 'system';

export const REDUCED_MOTION_STORAGE_KEY = 'cv_reduced_motion';

export const REDUCED_MOTION_CHANGE_EVENT = 'cv-reduced-motion-change';

export function isReducedMotionPreference(
  value: unknown
): value is ReducedMotionPreference {
  return value === 'system' || value === 'reduce' || value === 'full';
}

export function readReducedMotionPreference(): ReducedMotionPreference {
  return readPreference(
    REDUCED_MOTION_STORAGE_KEY,
    isReducedMotionPreference,
    DEFAULT_REDUCED_MOTION
  );
}

function prefersReducedMotionOS(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function resolveReducedMotion(
  preference: ReducedMotionPreference
): boolean {
  if (preference === 'reduce') return true;
  if (preference === 'full') return false;
  return prefersReducedMotionOS();
}

export function applyReducedMotion(preference: ReducedMotionPreference): void {
  const root = document.documentElement;
  if (preference === 'reduce') {
    root.setAttribute('data-reduced-motion', 'reduce');
  } else if (preference === 'full') {
    root.setAttribute('data-reduced-motion', 'full');
  } else {
    root.removeAttribute('data-reduced-motion');
  }
}
