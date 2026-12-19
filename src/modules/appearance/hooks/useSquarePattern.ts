import { type SquarePattern } from '@chessviewer-org/chess-viewer';

import {
  readSquarePattern,
  SQUARE_PATTERN_CHANGE_EVENT,
  SQUARE_PATTERN_STORAGE_KEY
} from '@/modules/appearance/boardPattern';

import { usePreferenceSetting } from './usePreferenceSetting';

export function useSquarePatternSetting(): [
  SquarePattern,
  (next: SquarePattern) => void
] {
  return usePreferenceSetting(
    SQUARE_PATTERN_STORAGE_KEY,
    SQUARE_PATTERN_CHANGE_EVENT,
    readSquarePattern
  );
}
