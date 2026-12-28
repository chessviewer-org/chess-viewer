import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import { addPositions } from '@/views/latex/utils/projectMerge';

export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const ENDGAME_FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

export const startProject = () =>
  addPositions(createDefaultProject(), [createPosition(START_FEN)]);
