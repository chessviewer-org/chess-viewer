import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import { t } from '@/lib/language/translate';
import { openOlive } from '@/lib/olive/openOlive';
import { TEXT_LIMIT } from '@/modules/latex/project/projectModel';

const CREDIT_FIELDS = 3;
const SEPARATOR = 3;
const ENTRY_LIMIT =
  MAX_POSITION_LENGTH + CREDIT_FIELDS * (TEXT_LIMIT + SEPARATOR) + 1;
const MAX_BYTES_PER_CHARACTER = 3;

export const BULK_INPUT_LIMIT = LATEX_MAX_POSITIONS * ENTRY_LIMIT;
export const BULK_FILE_MAX_BYTES = BULK_INPUT_LIMIT * MAX_BYTES_PER_CHARACTER;
export const BULK_FILE_TYPES = '.txt,.fen,.epd,.inp,.olv,.pbm,text/plain';

type BulkFileResult =
  | { text: string; error: null }
  | { text: null; error: string };

async function positionsText(name: string, text: string): Promise<string> {
  const olive = await openOlive(name, text);
  if (!olive) return text;
  return olive
    .filter(({ error }) => error === null)
    .map(({ source }) => source)
    .join('\n\n');
}

export async function readBulkFile(
  file: Pick<File, 'name' | 'size' | 'text'>
): Promise<BulkFileResult> {
  const tooLarge = {
    text: null,
    error: t('That file is larger than 100 maximum-length problems.')
  } as const;
  if (file.size > BULK_FILE_MAX_BYTES) return tooLarge;
  const text = await file
    .text()
    .then((content) => positionsText(file.name, content))
    .catch(() => null);
  if (text === null)
    return { text: null, error: t('That file could not be read.') };
  return text.length > BULK_INPUT_LIMIT ? tooLarge : { text, error: null };
}
