import { useState } from 'react';

const SKIP_CONFIRM_KEY = 'fen-history-skip-delete-confirm';

export function useArchiveDeletion(
  deleteFromArchive: (ids: number[]) => void,
  onDeleted: () => void
) {
  const [showModal, setShowModal] = useState(false);
  const [targetIds, setTargetIds] = useState<number[]>([]);
  const [doNotAskAgain, setDoNotAskAgain] = useState(
    () => localStorage.getItem(SKIP_CONFIRM_KEY) === 'true'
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
    localStorage.setItem(SKIP_CONFIRM_KEY, checked.toString());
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
