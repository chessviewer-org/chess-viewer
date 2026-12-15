import { useState } from 'react';

import styles from './styles/diagram-editor.module.scss';

interface Props {
  canShare: boolean;
  onApplyToAll: () => void;
}

export function ApplyToAllButton({ canShare, onApplyToAll }: Props) {
  const [applied, setApplied] = useState(false);
  return (
    <button
      type="button"
      className={styles.applyButton}
      disabled={!canShare}
      title={canShare ? undefined : 'Add another diagram to share details'}
      onClick={() => {
        onApplyToAll();
        setApplied(true);
      }}
      onBlur={() => setApplied(false)}
    >
      {applied ? 'Copied to every diagram' : 'Use for all diagrams'}
    </button>
  );
}
