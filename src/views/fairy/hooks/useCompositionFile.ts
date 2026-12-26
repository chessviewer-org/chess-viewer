import {
  parseFEN,
  positionContext,
  validateFENDetailed
} from 'problemist/fairy';
import { serializePopeye } from 'problemist/popeye';
import { popeyeProblems } from 'problemist/popeye';
import { useCallback } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import { saveBlob } from '@/lib/platform/saveBlob';

const MAX_FILE_BYTES = 1024 * 1024;

export function useCompositionFile({
  fen,
  onPosition,
  onCollection,
  notify
}: {
  fen: string;
  onPosition: (position: string) => void;
  onCollection: (name: string, problems: readonly string[]) => void;
  notify: Notify;
}) {
  const importFile = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_BYTES) {
        notify(t('Choose a Popeye or FEN file up to 1 MB.'), 'error');
        return;
      }
      const text = (await file.text()).trim();
      const problems = popeyeProblems(text);
      if (problems.length > 1) {
        onCollection(file.name, problems);
        return;
      }
      const validation = validateFENDetailed(text);
      if (validation.isValid) onPosition(text);
      else
        notify(
          validation.errorMessage ??
            t('{name} is not a Popeye or FEN file.', { name: file.name }),
          'error'
        );
    },
    [notify, onCollection, onPosition]
  );

  const saveFile = useCallback(() => {
    const validation = validateFENDetailed(fen);
    if (!validation.isValid) {
      notify(
        validation.errorMessage ?? t('Correct the position before saving.'),
        'error'
      );
      return;
    }
    const context = positionContext(fen);
    saveBlob(
      new Blob(
        [
          serializePopeye(parseFEN(fen), {
            ...context,
            commands: context.commands ?? []
          })
        ],
        { type: 'text/plain;charset=utf-8' }
      ),
      'fairy-problem',
      'inp'
    );
  }, [fen, notify]);

  return { importFile, saveFile };
}
