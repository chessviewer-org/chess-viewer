import { useState } from 'react';

import { localStore } from '@/lib/platform/browserStorage';

const SKIP_CONFIRM_KEY = 'fen-history-skip-delete-confirm';

export function useArchiveDeletion(
  deleteFromArchive: (ids: number[]) => void,
  onDeleted: () => void
) {
  const [showModal, setShowModal] = useState(false);
  const [targetIds, setTargetIds] = useState<number[]>([]);
  const [doNotAskAgain, setDoNotAskAgain] = useState(
    () => localStore.get(SKIP_CONFIRM_KEY) === 'true'
  );

  function request(ids: number[]) {
    if (doNotAskAgain) {
      deleteFromArchive(ids);
      onDeleted();
      return;
    }
    setTargetIds(ids);
    setShowModal(true);
  }

  function confirm() {
    if (targetIds.length === 0) return;
    deleteFromArchive(targetIds);
    setTargetIds([]);
    onDeleted();
    setShowModal(false);
  }

  function changeDoNotAskAgain(checked: boolean) {
    setDoNotAskAgain(checked);
    localStore.set(SKIP_CONFIRM_KEY, String(checked));
  }

  return {
    showModal,
    setShowModal,
    targetCount: targetIds.length,
    doNotAskAgain,
    request,
    confirm,
    changeDoNotAskAgain
  };
}
