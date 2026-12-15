import { useCallback, useMemo, useRef, useState } from 'react';

import {
  applyProblem,
  isProblemDirty,
  type MetadataKey,
  type ProblemError,
  type ProblemFields,
  problemStatus,
  readProblem
} from '@/components/interactions/FairySetup/problemModel';
import { useValueChange } from '@/shared/hooks/useValueChange';
import { positionContext, validateFEN } from '@/shared/utils/fenParser';

export function useProblemDraft(
  fen: string,
  onChange: (position: string) => void
) {
  const refs = {
    stipulation: useRef<HTMLInputElement>(null),
    conditions: useRef<HTMLInputElement | HTMLTextAreaElement>(null),
    options: useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  };
  const [error, setError] = useState<ProblemError | null>(null);
  const [applied, setApplied] = useState(false);

  const commandsKey = useMemo(
    () =>
      validateFEN(fen)
        ? JSON.stringify(positionContext(fen).commands ?? [])
        : null,
    [fen]
  );
  const initialProblem = useMemo(() => readProblem(commandsKey), [commandsKey]);
  const [draft, setDraft] = useState(initialProblem);
  const [savedDraft, setSavedDraft] = useState(initialProblem);

  useValueChange(commandsKey, () => {
    if (commandsKey === null) return;
    setDraft(initialProblem);
    setSavedDraft(initialProblem);
    setError(null);
  });

  const isDirty = isProblemDirty(draft, savedDraft);

  const update = useCallback((changes: Partial<ProblemFields>) => {
    setDraft((current) => ({ ...current, ...changes }));
    setError(null);
    setApplied(false);
  }, []);
  const updateMetadata = (key: MetadataKey, value: string) =>
    update({ metadata: { ...draft.metadata, [key]: value } });
  const setConditions = useCallback(
    (conditions: string) => update({ conditions }),
    [update]
  );
  const setOptions = useCallback(
    (options: string) => update({ options }),
    [update]
  );

  const saveProblem = () => {
    if (!isDirty) return;
    const result = applyProblem(fen, draft);
    if (result.error) {
      setError(result.error);
      const { field } = result.error;
      if (field !== 'position' && field !== 'twin')
        refs[field].current?.focus();
      return;
    }
    setSavedDraft(draft);
    setError(null);
    setApplied(true);
    onChange(result.value);
  };

  const fieldError = (field: ProblemError['field']) =>
    error?.field === field ? error.message : null;

  const discard = () => {
    setDraft(savedDraft);
    setError(null);
  };

  const { state, status } = problemStatus(error, isDirty, applied);

  return {
    refs,
    draft,
    error,
    isDirty,
    update,
    updateMetadata,
    setConditions,
    setOptions,
    saveProblem,
    discard,
    fieldError,
    state,
    status
  };
}
