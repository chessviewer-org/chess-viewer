import { type CSSProperties, useMemo } from 'react';

import { hintColor, threatColor } from '@/shared/utils/color/accent';

export function useBoardRootStyle(
  lightSquare: string,
  darkSquare: string,
  hatched: boolean
): CSSProperties {
  return useMemo(() => {
    const visible = hatched ? [lightSquare] : [lightSquare, darkSquare];
    return {
      '--hint-color': hintColor(...visible),
      '--threat-color': threatColor(...visible)
    } as CSSProperties;
  }, [hatched, lightSquare, darkSquare]);
}
