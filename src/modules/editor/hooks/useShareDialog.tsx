import { getFENValidationError, parseFEN } from 'problemist/fairy';
import { useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { standInGlyphs } from '@/lib/pieces/standInGlyphs';
import { EmbedSection } from '@/modules/editor/components/EmbedSection';
import { ShareDialog } from '@/modules/editor/components/ShareDialog';
import { canEmbed, type EmbedBoard } from '@/modules/embed/embedAddress';

import { useShareBoard } from './useShareBoard';

function drawnShapes(fen: string): ReadonlyMap<string, string> {
  return getFENValidationError(fen)
    ? new Map()
    : standInGlyphs(parseFEN(fen).flat());
}

export function useShareDialog(
  fen: string,
  onNotify: Notify | undefined,
  embedLook: Omit<EmbedBoard, 'fen' | 'shapes'>
) {
  const [isOpen, setIsOpen] = useState(false);
  const { positionUrl, copied, copyLink } = useShareBoard({
    fen,
    ...(onNotify ? { onNotify } : {})
  });

  const board = isOpen ? { ...embedLook, fen, shapes: drawnShapes(fen) } : null;

  const dialog = (
    <ShareDialog
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      positionUrl={positionUrl}
      copied={copied}
      onCopyLink={() => void copyLink()}
    >
      {board && canEmbed(board, window.location.origin) && (
        <EmbedSection board={board} onNotify={onNotify} />
      )}
    </ShareDialog>
  );

  return { openShare: () => setIsOpen(true), shareDialog: dialog };
}
