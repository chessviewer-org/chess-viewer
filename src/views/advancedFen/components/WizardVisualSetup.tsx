import { memo } from 'react';

import { BoardStylePanel } from '@/modules/appearance/BoardStyle/BoardStylePanel';
import type { useAdvancedFen } from '@/views/advancedFen/hooks/useAdvancedFen';
import styles from '@/views/advancedFen/styles/advanced-fen-layout.module.scss';

type AdvancedFenReturn = ReturnType<typeof useAdvancedFen>;

interface WizardVisualSetupProps {
  state: AdvancedFenReturn['state'];
  handlers: AdvancedFenReturn['handlers'];
}

export const WizardVisualSetup = memo(function WizardVisualSetup({
  state,
  handlers
}: WizardVisualSetupProps) {
  return (
    <div className={styles.visualSetup}>
      <BoardStylePanel
        lightSquare={state.theme.lightSquare}
        darkSquare={state.theme.darkSquare}
        pieceStyle={state.pieceStyle}
        onApplyTheme={handlers.handleApplyPresetTheme}
        onSelectPiece={handlers.setPieceStyle}
      />
    </div>
  );
});
