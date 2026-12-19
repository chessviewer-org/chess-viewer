import { useEffect } from 'react';

import type { PopeyeMove } from '@/lib/engines/popeye/output';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import { ModalShell } from '@/ui/Modal/ModalShell';

interface Props {
  moves: PopeyeMove[];
  onPick: (move: PopeyeMove) => void;
  onCancel: () => void;
}
export function PopeyeMoveChoices({ moves, onPick, onCancel }: Props) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    };
    document.addEventListener('keydown', close, true);
    return () => document.removeEventListener('keydown', close, true);
  }, [onCancel]);
  return (
    <ModalShell
      isOpen={moves.length > 1}
      onClose={onCancel}
      title="Choose move"
    >
      <p className={styles.hint}>Choose the complete move.</p>
      <div className={styles.moveChoices}>
        {moves.map((move) => (
          <button key={move.text} type="button" onClick={() => onPick(move)}>
            {move.text}
          </button>
        ))}
      </div>
    </ModalShell>
  );
}
