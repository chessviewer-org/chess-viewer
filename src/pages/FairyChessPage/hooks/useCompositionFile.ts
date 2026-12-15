import { useCallback } from 'react';

import type { Notify } from '@/engines/core/types';
import {
  parseFEN,
  positionContext,
  validateFENDetailed
} from '@/shared/utils/fenParser';
import { serializePopeye } from '@/shared/utils/popeye';
import { popeyeProblems } from '@/shared/utils/popeyeTranslation';
import { saveBlob } from '@/shared/utils/saveBlob';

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
        notify('Choose a Popeye or FEN file up to 1 MB.', 'error');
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
            `${file.name} is not a Popeye or FEN file.`,
          'error'
        );
    },
    [notify, onCollection, onPosition]
  );

  const saveFile = useCallback(() => {
    const validation = validateFENDetailed(fen);
    if (!validation.isValid) {
      notify(
        validation.errorMessage ?? 'Correct the position before saving.',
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
