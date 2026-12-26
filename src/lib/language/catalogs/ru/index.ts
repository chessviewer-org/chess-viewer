import type { Catalog } from '@/lib/language/catalog';

import { account } from './account';
import { analysis } from './analysis';
import { batch } from './batch';
import { editor } from './editor';
import { exporting } from './exporting';
import { extra } from './extra';
import { fairy } from './fairy';
import { latex } from './latex';
import { records } from './records';
import { shell } from './shell';

export const catalog = {
  ...shell,
  ...editor,
  ...exporting,
  ...analysis,
  ...account,
  ...fairy,
  ...records,
  ...batch,
  ...latex,
  ...extra
} satisfies Catalog;
