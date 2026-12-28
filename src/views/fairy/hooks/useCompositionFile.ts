import {
  parseFEN,
  positionContext,
  validateFENDetailed
} from 'problemist/fairy';
import { popeyeProblems, serializePopeye } from 'problemist/popeye';
import { useCallback } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import { openOlive } from '@/lib/olive/openOlive';
import { logger } from '@/lib/platform/logger';
import { saveBlob } from '@/lib/platform/saveBlob';
import { hideInvisible, showInvisible } from '@/lib/popeye/invisible';
import { markRemark, takeMarks } from '@/lib/popeye/markRemark';

import type { ImportedProblem } from './useProblemCollection';

const MAX_FILE_BYTES = 1024 * 1024;

type CompositionFormat = 'inp' | 'olv';

const MIME_TYPES: Readonly<Record<CompositionFormat, string>> = {
  inp: 'text/plain;charset=utf-8',
  olv: 'application/yaml;charset=utf-8'
};

function popeyeText(fen: string, marks: string): string {
  const context = positionContext(fen);
  const commands = context.commands ?? [];
  return showInvisible(
    serializePopeye(parseFEN(fen), {
      ...context,
      commands: marks
        ? [...commands, { keyword: 'remark', value: markRemark(marks) }]
        : commands
    })
  );
}

async function readProblems(
  name: string,
  text: string
): Promise<ImportedProblem[]> {
  const olive = await openOlive(name, text);
  if (olive && olive.length > 0) return olive;
  const source = text.trim();
  const problems = popeyeProblems(source);
  return (problems.length > 1 ? problems : [source]).map((problem) => ({
    ...takeMarks(hideInvisible(problem)),
    olive: null,
    error: null
  }));
}

export function useCompositionFile({
  fen,
  olive,
  readMarks,
  onProblem,
  onCollection,
  notify
}: {
  fen: string;
  olive: string | null;
  readMarks: () => string;
  onProblem: (problem: ImportedProblem) => void;
  onCollection: (name: string, problems: readonly ImportedProblem[]) => void;
  notify: Notify;
}) {
  const importFile = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_BYTES) {
        notify(t('Choose a Popeye, Olive or FEN file up to 1 MB.'), 'error');
        return;
      }
      let problems: ImportedProblem[];
      try {
        problems = await readProblems(file.name, await file.text());
      } catch (error) {
        logger.error('Could not read the composition file:', error);
        notify(t('Could not read {name}.', { name: file.name }), 'error');
        return;
      }
      const [first, ...others] = problems;
      if (!first) return;
      if (others.length > 0) {
        onCollection(file.name, [first, ...others]);
        return;
      }
      const validation = validateFENDetailed(first.source);
      if (!first.error && validation.isValid) onProblem(first);
      else
        notify(
          first.error ??
            validation.errorMessage ??
            t('{name} is not a Popeye, Olive or FEN file.', {
              name: file.name
            }),
          'error'
        );
    },
    [notify, onCollection, onProblem]
  );

  const saveFile = useCallback(
    async (format: CompositionFormat) => {
      const validation = validateFENDetailed(fen);
      if (!validation.isValid) {
        notify(
          validation.errorMessage ?? t('Correct the position before saving.'),
          'error'
        );
        return;
      }
      let text: string;
      try {
        const marks = readMarks();
        text =
          format === 'olv'
            ? (await import('@/lib/olive/writeOlive')).writeOlive(
                fen,
                marks,
                olive
              )
            : popeyeText(fen, marks);
      } catch (error) {
        logger.error('Could not save the composition file:', error);
        notify(
          t('Could not save the file. Check your connection and try again.'),
          'error'
        );
        return;
      }
      saveBlob(
        new Blob([text], { type: MIME_TYPES[format] }),
        'fairy-problem',
        format
      );
    },
    [fen, notify, olive, readMarks]
  );

  return { importFile, saveFile };
}
