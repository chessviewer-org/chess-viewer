import type { MoveAnnotation } from '@/components/interactions/Analysis/tree/model';

export const ANNOTATION_LABELS: Record<MoveAnnotation, string> = {
  '!': 'Good move',
  '?': 'Poor move',
  '!!': 'Brilliant move',
  '??': 'Blunder',
  '!?': 'Interesting move',
  '?!': 'Dubious move'
};
