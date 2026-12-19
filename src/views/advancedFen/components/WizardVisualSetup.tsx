import { memo } from 'react';

import { BoardStylePanel } from '@/modules/appearance/BoardStyle/BoardStylePanel';
import type { useAdvancedFEN } from '@/views/advancedFen/hooks/useAdvancedFEN';
import styles from '@/views/advancedFen/styles/advanced-fen-layout.module.scss';

// Types
type AdvancedFENReturn = ReturnType<typeof useAdvancedFEN>;

interface WizardVisualSetupProps {
  state: AdvancedFENReturn['state'];
  handlers: AdvancedFENReturn['handlers'];
}

export const WizardVisualSetup = memo(function WizardVisualSetup({
  state,
  handlers
}: WizardVisualSetupProps) {
  return (
    <div className={styles['visualSetup']}>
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

WizardVisualSetup.displayName = 'WizardVisualSetup';
