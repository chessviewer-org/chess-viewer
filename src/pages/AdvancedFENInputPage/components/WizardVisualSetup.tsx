import { memo } from 'react';

import { BoardStylePanel } from '@/components/features/BoardStyle/BoardStylePanel';
import type { useAdvancedFEN } from '@/pages/AdvancedFENInputPage/hooks/useAdvancedFEN';
import styles from '@/pages/AdvancedFENInputPage/styles/advanced-fen-layout.module.scss';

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
