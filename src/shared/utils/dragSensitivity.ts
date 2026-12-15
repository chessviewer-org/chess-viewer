import { readPreference } from './preferenceStorage';

export type DragSensitivity = 'low' | 'medium' | 'high';

const DEFAULT_DRAG_SENSITIVITY: DragSensitivity = 'medium';

export const DRAG_SENSITIVITY_STORAGE_KEY = 'cv_drag_sensitivity';
export const DRAG_SENSITIVITY_CHANGE_EVENT = 'cv-drag-sensitivity-change';

const TOUCH_DRAG_THRESHOLD_PX: Record<DragSensitivity, number> = {
  low: 18,
  medium: 10,
  high: 5
};

const MOUSE_DRAG_THRESHOLD_PX: Record<DragSensitivity, number> = {
  low: 8,
  medium: 4,
  high: 2
};

export function isDragSensitivity(value: unknown): value is DragSensitivity {
  return value === 'low' || value === 'medium' || value === 'high';
}

export function readDragSensitivity(): DragSensitivity {
  return readPreference(
    DRAG_SENSITIVITY_STORAGE_KEY,
    isDragSensitivity,
    DEFAULT_DRAG_SENSITIVITY
  );
}

export function dragThreshold(pointerType: string): number {
  const table =
    pointerType === 'mouse' ? MOUSE_DRAG_THRESHOLD_PX : TOUCH_DRAG_THRESHOLD_PX;
  return table[readDragSensitivity()];
}
