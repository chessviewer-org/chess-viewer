import type { MetadataKey } from 'problemist/popeye';

import { type Label } from '@/lib/language/translate';

export const METADATA_LABELS: Record<MetadataKey, Label> = {
  author: 'Author',
  title: 'Title',
  origin: 'Source',
  remark: 'Remark',
  twin: 'Twins'
};
