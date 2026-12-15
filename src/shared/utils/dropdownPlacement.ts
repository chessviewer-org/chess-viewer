export type DropdownSide = 'below' | 'above';

export interface DropdownPlacement {
  side: DropdownSide;
  available: number;
  maxHeight: number;
}

export const DROPDOWN_EDGE = 8;

export function dropdownPlacement(
  anchor: { top: number; bottom: number },
  contentHeight: number,
  viewportHeight: number,
  gap = 0
): DropdownPlacement {
  const below = viewportHeight - DROPDOWN_EDGE - gap - anchor.bottom;
  const above = anchor.top - DROPDOWN_EDGE - gap;
  const side = contentHeight <= below || below >= above ? 'below' : 'above';
  const available = side === 'below' ? below : above;
  return { side, available, maxHeight: Math.min(contentHeight, available) };
}
