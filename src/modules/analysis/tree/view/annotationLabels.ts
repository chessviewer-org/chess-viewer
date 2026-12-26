import { type Label } from '@/lib/language/translate';
import type { MoveAnnotation } from '@/modules/analysis/tree/model';

export const ANNOTATION_LABELS: Record<MoveAnnotation, Label> = {
  '!': 'Good move',
  '?': 'Poor move',
  '!!': 'Brilliant move',
  '??': 'Blunder',
  '!?': 'Interesting move',
  '?!': 'Dubious move'
};
