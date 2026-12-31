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

export const ANNOTATION_TONES: Record<MoveAnnotation, string> = {
  '!': 'good',
  '?': 'mistake',
  '!!': 'brilliant',
  '??': 'blunder',
  '!?': 'interesting',
  '?!': 'dubious'
};
