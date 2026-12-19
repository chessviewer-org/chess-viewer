import { useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { ShareDialog } from '@/modules/editor/components/ShareDialog';

import { useShareBoard } from './useShareBoard';

export function useShareDialog(fen: string, onNotify: Notify | undefined) {
  const [isOpen, setIsOpen] = useState(false);
  const { payload, copied, copyLink } = useShareBoard({
    fen,
    ...(onNotify ? { onNotify } : {})
  });

  const dialog = (
    <ShareDialog
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      fen={fen}
      positionUrl={payload.positionUrl}
      copied={copied}
      onCopyLink={() => void copyLink()}
    />
  );

  return { openShare: () => setIsOpen(true), shareDialog: dialog };
}
